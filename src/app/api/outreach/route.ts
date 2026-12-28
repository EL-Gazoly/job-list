import { NextResponse } from "next/server";
import { configured, docId, get, list, patch, upsert, type Row } from "@/lib/convex";
import { HEX32, codeOk, headerCode, limited } from "@/lib/guard";
import { FIELDS, isStatus, parseFields, type Field, type OutreachEmail } from "@/lib/outreach";
import { DELETED } from "@/lib/status";

// Outreach has its own table. Nothing here writes to applications, and nothing bumps settings/meta,
// so the board never re-reads because an email was logged.
const no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

function refuse(req: Request, bucket: string, max: number) {
  if (limited(req, bucket, max)) return no("slow down", 429);
  if (!configured()) return no("not configured", 503);
  if (!codeOk(headerCode(req))) return no("Wrong access code", 401);
  return null;
}
const readBody = async (req: Request) => {
  try { const b: unknown = await req.json(); return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null; } catch { return null; }
};

export async function GET(req: Request) {
  const refused = refuse(req, "outreach-get", 60); if (refused) return refused;
  const params = new URL(req.url).searchParams;
  const company = params.get("company")?.trim() || undefined, status = params.get("status") || "";
  if (status && !isStatus(status)) return no("Unknown status");
  try {
    let rows: Row[] = await list("outreach_emails", { company, limit: 1000 });
    if (status) rows = rows.filter((r) => r.status === status);
    // one read per distinct application: a deleted or missing one is reported as unlinked
    const ids = [...new Set(rows.map((r) => r.application_id).filter(Boolean))];
    const live = new Set((await Promise.all(ids.map(async (id) => { const a = await get("applications", id); return a && a.status !== DELETED ? id : ""; }))).filter(Boolean));
    const emails: OutreachEmail[] = rows.map((r) => ({
      ...(Object.fromEntries(Object.keys(FIELDS).map((k) => [k, r[k] ?? ""])) as Record<Field, string>),
      id: r.rowId, created_at: r.rowCreated, application_id: live.has(r.application_id) ? r.application_id : null,
    }));
    return NextResponse.json({ ok: true, emails });
  } catch { return no("upstream error", 502); }
}

export async function POST(req: Request) {
  const refused = refuse(req, "outreach-post", 60); if (refused) return refused;
  const body = await readBody(req); if (!body) return no("Invalid request");
  const { id: given, ...rest } = body;
  if (given !== undefined && (typeof given !== "string" || !HEX32.test(given))) return no("Bad id");
  const data = parseFields(rest); if (typeof data === "string") return no(data);
  const id = typeof given === "string" ? given
    : docId(["outreach", data.channel || "email", data.recipient_address, data.sent_at, data.subject].join("|"));
  try {
    const existing = await get("outreach_emails", id);
    // a retry or an update only writes what was sent, so it can't reset a "replied" status
    const merged = { channel: "email", status: "sent", ...(existing as Partial<Record<Field, string>> | null), ...data };
    if (!merged.company || !merged.recipient_address || !merged.sent_at) return no("company, recipient_address and sent_at are required");
    const result = await upsert("outreach_emails", id, existing ? data : (merged as Record<string, string>));
    return NextResponse.json({ ok: true, id, result });
  } catch { return no("Could not save. Try again.", 502); }
}

export async function PATCH(req: Request) {
  const refused = refuse(req, "outreach-patch", 60); if (refused) return refused;
  const body = await readBody(req); if (!body) return no("Invalid request");
  const { id, ...rest } = body;
  if (typeof id !== "string" || !HEX32.test(id)) return no("Bad id");
  const extra = Object.keys(rest).find((k) => k !== "status" && k !== "notes");
  if (extra) return no(`Only status and notes can change, not ${extra}`);
  const data = parseFields(rest); if (typeof data === "string") return no(data);
  if (!Object.keys(data).length) return no("Nothing to change");
  try { await patch("outreach_emails", id, data as Record<string, string>); }
  catch (e) { return (e as { status?: number }).status === 404 ? no("Email not found", 404) : no("Could not save. Try again.", 502); }
  return NextResponse.json({ ok: true });
}
