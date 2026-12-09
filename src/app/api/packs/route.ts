import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bumpMeta } from "@/lib/db";
import { aw, configured, dbPath } from "@/lib/appwrite";
import { HEX32, codeOk, headerCode, limited, q } from "@/lib/guard";

type Row = Record<string, string>;
const no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const SELECT = `{"method":"select","values":["$id","company","role","link","route","visa","website","reason","apply_via","status","created","cover_letter","answers","cv_md"]}`;

export async function GET(req: Request) {
  if (limited(req, "packs-get", 60)) return no("slow down", 429);
  if (!configured()) return no("not configured", 503);
  if (!codeOk(headerCode(req))) return no("locked", 401);
  try {
    const { rows } = await aw<{ rows: Row[] }>("GET", `${dbPath("packs")}?${q(`{"method":"equal","attribute":"status","values":["ready"]}`, `{"method":"orderDesc","attribute":"$createdAt"}`, `{"method":"limit","values":[50]}`, SELECT)}`);
    return NextResponse.json({ ok: true, packs: rows.map((r) => ({ id: r.$id, company: r.company, role: r.role, link: r.link, route: r.route, visa: r.visa, website: r.website, reason: r.reason, applyVia: r.apply_via, created: r.created, coverLetter: r.cover_letter, answers: r.answers, hasCv: Boolean(r.cv_md) })) });
  } catch { return no("upstream error", 502); }
}

export async function POST(req: Request) {
  if (limited(req, "packs-post", 20)) return no("slow down", 429);
  if (!configured()) return no("not configured", 503);
  if (!codeOk(headerCode(req))) return no("Wrong access code", 401);
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return no("Invalid request"); }
  const id = typeof b.id === "string" ? b.id : "", action = b.action;
  if (!HEX32.test(id) || (action !== "applied" && action !== "dismiss")) return no("Bad request");
  try {
    if (action === "applied") {
      const r = await aw<Row>("GET", `${dbPath("packs")}/${id}?${q(SELECT)}`);
      const data = { company: r.company, role: r.role, region: r.route === "egypt" ? "egypt" : "abroad", status: "applied", applied_on: new Date().toISOString().slice(0, 10), link: r.link || "", ask: "", notes: "Applied by me from the Human-only pack", description: "", website: r.website || "", route: r.route || "", visa: r.visa || "" };
      try { await aw("POST", dbPath("applications"), { rowId: id, data }); }
      catch (e) { if ((e as { status?: number }).status === 409) await aw("PATCH", `${dbPath("applications")}/${id}`, { data: { status: "applied", applied_on: data.applied_on } }); else throw e; }
      await aw("PATCH", `${dbPath("packs")}/${id}`, { data: { status: "done" } });
    } else await aw("PATCH", `${dbPath("packs")}/${id}`, { data: { status: "dismissed" } });
  } catch (e) { return no((e as { status?: number }).status === 404 ? "Pack not found" : "Could not save. Try again.", 502); }
  revalidatePath("/");
  await bumpMeta();
  return NextResponse.json({ ok: true });
}
