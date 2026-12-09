import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bumpMeta } from "@/lib/db";
import { aw, configured, dbPath, docId } from "@/lib/appwrite";

export const dynamic = "force-dynamic";
const hits = new Map<string, number[]>();           // best-effort per-instance rate limit
const sha = (s: string) => createHash("sha256").update(s).digest();
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max) : "");
const ROUTES = ["egypt", "europe", "canada", "australia", "worldwide"];
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim();
  const now = Date.now(); const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 5) return bad("Too many attempts. Wait a minute.", 429);
  hits.set(ip, [...recent, now]);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return bad("Invalid request"); }
  if (clean(b.nickname, 50)) return NextResponse.json({ ok: true });           // honeypot: pretend success to bots

  const code = process.env.APPLY_FORM_CODE;
  if (!code) return bad("Form is not configured", 503);
  if (!timingSafeEqual(sha(clean(b.code, 200)), sha(code))) return bad("Wrong access code", 401);
  if (!configured()) return bad("Database is not configured", 503);

  const company = clean(b.company, 255), role = clean(b.role, 255);
  const website = clean(b.website, 500), description = clean(b.description, 10000);
  if (!company || !role) return bad("Company and role are required");
  if (website) { try { const u = new URL(website.includes("://") ? website : `https://${website}`); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { return bad("Website must be a valid http(s) URL"); } }
  const site = website && !website.includes("://") ? `https://${website}` : website;

  const data = { company, role, region: clean(b.region, 20) === "egypt" ? "egypt" : "abroad", status: "applied", applied_on: new Date().toISOString().slice(0, 10), link: "", ask: "", notes: "", description, website: site, route: ROUTES.includes(clean(b.route, 20)) ? clean(b.route, 20) : "", visa: b.visa === true ? "Visa / relocation support" : "" };
  const id = docId(`${company}|${role}`);
  try {
    try { await aw("POST", dbPath("applications"), { rowId: id, data }); }
    catch (e) { if ((e as { status?: number }).status === 409) await aw("PATCH", `${dbPath("applications")}/${id}`, { data }); else throw e; }
  } catch { return bad("Could not save. Try again.", 502); }
  revalidatePath("/");
  await bumpMeta();
  return NextResponse.json({ ok: true });
}
