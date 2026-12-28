import { createHash } from "node:crypto";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

// Server-only Convex access. Every function demands CONVEX_SERVER_KEY (also set as SERVER_KEY
// in the Convex deployment), so the browser can never read or write the tables directly.
export type Table = "applications" | "jobs" | "packs" | "skipped" | "runs" | "settings" | "outreach_emails";
export type Row = Record<string, string> & { rowId: string; rowCreated: string };

export const configured = () => Boolean(process.env.CONVEX_URL && process.env.CONVEX_SERVER_KEY);
export const docId = (s: string) => createHash("sha1").update(s.toLowerCase()).digest("hex").slice(0, 32);

const client = () => new ConvexHttpClient(process.env.CONVEX_URL!, { skipConvexDeploymentUrlCheck: true });
const key = () => process.env.CONVEX_SERVER_KEY!;
type Args = Record<string, unknown>;
const q = (name: string) => makeFunctionReference<"query", Args, unknown>(name);
const m = (name: string) => makeFunctionReference<"mutation", Args, unknown>(name);
const fail = (e: unknown) => Object.assign(new Error(String((e as Error).message)), { status: /NOT_FOUND/.test(String((e as Error).message)) ? 404 : 502 });

export async function list(table: Table, opts: { status?: string[]; limit?: number; omit?: string[]; company?: string } = {}): Promise<Row[]> {
  try { return (await client().query(q("data:list"), { key: key(), table, ...opts })) as Row[]; } catch (e) { throw fail(e); }
}
export async function get(table: Table, id: string, omit?: string[]): Promise<Row | null> {
  try {
    const r = (await client().query(q("data:get"), { key: key(), table, id })) as Row | null;
    if (r && omit) for (const k of omit) delete (r as Record<string, unknown>)[k];
    return r;
  } catch (e) { throw fail(e); }
}
/** Insert or merge. Resolves "created" | "updated". */
export async function upsert(table: Table, id: string, data: Record<string, string>): Promise<string> {
  try { return (await client().mutation(m("data:upsert"), { key: key(), table, id, data })) as string; } catch (e) { throw fail(e); }
}
/** Merge into an existing row; rejects with status 404 when the row does not exist. */
export async function patch(table: Table, id: string, data: Record<string, string>): Promise<void> {
  try { await client().mutation(m("data:patch"), { key: key(), table, id, data }); } catch (e) { throw fail(e); }
}
