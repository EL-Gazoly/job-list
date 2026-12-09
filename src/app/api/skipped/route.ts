import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bumpMeta } from "@/lib/db";
import { aw, configured, dbPath } from "@/lib/appwrite";
import { HEX32, codeOk, headerCode, limited, q } from "@/lib/guard";

type Row = Record<string, string>;
const no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function GET(req: Request) {
  if (limited(req, "skipped-get", 60)) return no("slow down", 429);
  if (!configured()) return no("not configured", 503);
  if (!codeOk(headerCode(req))) return no("locked", 401);
  try {
    const { rows } = await aw<{ rows: Row[] }>("GET", `${dbPath("skipped")}?${q(`{"method":"equal","attribute":"status","values":["skipped","queued"]}`, `{"method":"orderDesc","attribute":"$createdAt"}`, `{"method":"limit","values":[100]}`)}`);
    return NextResponse.json({ ok: true, jobs: rows.map((r) => ({ id: r.$id, company: r.company, title: r.title, location: r.location, route: r.route, url: r.url, reason: r.reason, source: r.source, status: r.status, created: r.created })) });
  } catch { return no("upstream error", 502); }
}

export async function POST(req: Request) {
  if (limited(req, "skipped-post", 30)) return no("slow down", 429);
  if (!configured()) return no("not configured", 503);
  if (!codeOk(headerCode(req))) return no("Wrong access code", 401);
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return no("Invalid request"); }
  const id = typeof b.id === "string" ? b.id : "", action = b.action;
  if (!HEX32.test(id) || (action !== "approve" && action !== "dismiss")) return no("Bad request");
  try { await aw("PATCH", `${dbPath("skipped")}/${id}`, { data: { status: action === "approve" ? "approved" : "dismissed" } }); }
  catch (e) { return no((e as { status?: number }).status === 404 ? "Job not found" : "Could not save. Try again.", 502); }
  revalidatePath("/");
  await bumpMeta();
  return NextResponse.json({ ok: true });
}
