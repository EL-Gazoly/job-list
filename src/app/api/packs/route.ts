import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bumpMeta } from "@/lib/db";
import { configured, get, list, patch, upsert, type Row as CRow } from "@/lib/convex";
import { HEX32, codeOk, headerCode, limited } from "@/lib/guard";

type Row = CRow;
const no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const OMIT = ["cv_pdf"];  // heavy base64 PDF, only served by /api/packs/pdf

export async function GET(req: Request) {
  if (limited(req, "packs-get", 60)) return no("slow down", 429);
  if (!configured()) return no("not configured", 503);
  if (!codeOk(headerCode(req))) return no("locked", 401);
  try {
    const rows: Row[] = await list("packs", { status: ["ready"], limit: 50, omit: OMIT });
    return NextResponse.json({ ok: true, packs: rows.map((r) => ({ id: r.rowId, company: r.company, role: r.role, link: r.link, route: r.route, visa: r.visa, website: r.website, reason: r.reason, applyVia: r.apply_via, created: r.created, coverLetter: r.cover_letter, answers: r.answers, hasCv: Boolean(r.cv_md) })) });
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
      const r = await get("packs", id, OMIT);
      if (!r) throw Object.assign(new Error("NOT_FOUND"), { status: 404 });
      const data = { company: r.company, role: r.role, region: r.route === "egypt" ? "egypt" : "abroad", status: "applied", applied_on: new Date().toISOString().slice(0, 10), link: r.link || "", ask: "", notes: "Applied by me from the Human-only pack", description: "", website: r.website || "", route: r.route || "", visa: r.visa || "" };
      // new row gets the full record; an existing one only flips to applied (keeps its notes etc.)
      if ((await get("applications", id)) === null) await upsert("applications", id, data);
      else await patch("applications", id, { status: "applied", applied_on: data.applied_on });
      await patch("packs", id, { status: "done" });
    } else await patch("packs", id, { status: "dismissed" });
  } catch (e) { return no((e as { status?: number }).status === 404 ? "Pack not found" : "Could not save. Try again.", 502); }
  revalidatePath("/");
  await bumpMeta();
  return NextResponse.json({ ok: true });
}
