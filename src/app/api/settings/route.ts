import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bumpMeta } from "@/lib/db";
import { aw, configured, dbPath } from "@/lib/appwrite";

const hits = new Map<string, number[]>();
const sha = (s: string) => createHash("sha256").update(s).digest();
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
const int = (v: unknown, lo: number, hi: number) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; };

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim(), now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000); hits.set(ip, [...recent, now]);
  if (recent.length >= 10) return bad("Too many attempts. Wait a minute.", 429);
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return bad("Invalid request"); }
  const code = process.env.APPLY_FORM_CODE;
  if (!code || !configured()) return bad("Not configured", 503);
  const given = typeof b.code === "string" ? b.code.slice(0, 200) : "";
  if (!timingSafeEqual(sha(given), sha(code))) return bad("Wrong access code", 401);

  const data: Record<string, string> = { updated: new Date().toISOString().slice(0, 19), state: "settings changed, applied at the next check" };
  if (typeof b.enabled === "boolean") data.enabled = String(b.enabled);
  if (b.dailyCap !== undefined) { const n = int(b.dailyCap, 1, 100); if (n === null) return bad("Daily cap must be 1 to 100"); data.dailyCap = String(n); }
  if (b.hourStart !== undefined) { const n = int(b.hourStart, 0, 23); if (n === null) return bad("Start hour must be 0 to 23"); data.hourStart = String(n); }
  if (b.hourEnd !== undefined) { const n = int(b.hourEnd, 1, 24); if (n === null) return bad("End hour must be 1 to 24"); data.hourEnd = String(n); }
  if (Object.keys(data).length === 2) return bad("Nothing to change");
  try { await aw("PATCH", `${dbPath("settings")}/auto`, { data }); } catch { return bad("Could not save. Try again.", 502); }
  revalidatePath("/");
  await bumpMeta();
  return NextResponse.json({ ok: true });
}
