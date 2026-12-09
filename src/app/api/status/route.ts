import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bumpMeta } from "@/lib/db";
import { aw, configured, dbPath } from "@/lib/appwrite";
import { STATUS_VALUES } from "@/lib/status";

const hits = new Map<string, number[]>();
const sha = (s: string) => createHash("sha256").update(s).digest();
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim(), now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000); hits.set(ip, [...recent, now]);
  if (recent.length >= 20) return bad("Too many attempts. Wait a minute.", 429);
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return bad("Invalid request"); }
  const code = process.env.APPLY_FORM_CODE;
  if (!code || !configured()) return bad("Not configured", 503);
  const given = typeof b.code === "string" ? b.code.slice(0, 200) : "";
  if (!timingSafeEqual(sha(given), sha(code))) return bad("Wrong access code", 401);
  const id = typeof b.id === "string" ? b.id : "", status = typeof b.status === "string" ? b.status : "", date = typeof b.date === "string" ? b.date : "";
  if (!/^[a-f0-9]{32}$/.test(id)) return bad("Bad job id");
  const clearSignal = b.clearSignal === true;
  if (!status && !date && !clearSignal) return bad("Nothing to change");
  if (status && !STATUS_VALUES.includes(status)) return bad("Unknown status");
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || Date.parse(date) > Date.now() + 864e5)) return bad("Date must be YYYY-MM-DD and not in the future");
  const data: Record<string, string> = {};
  if (status) { data.status = status; data.signal = ""; data.signal_note = ""; data.signal_at = ""; }   // tagging confirms/dismisses any email suggestion
  if (clearSignal) { data.signal = ""; data.signal_note = ""; data.signal_at = ""; }
  if (date) data.applied_on = date;
  try { await aw("PATCH", `${dbPath("applications")}/${id}`, { data }); }
  catch (e) { return bad((e as { status?: number }).status === 404 ? "Job not found" : "Could not save. Try again.", 502); }
  revalidatePath("/");
  await bumpMeta();
  return NextResponse.json({ ok: true });
}
