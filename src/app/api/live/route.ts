import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getApplications, getAutoApply, getMetaVersion } from "@/lib/db";

// Per-instance memo so a burst of polls costs nothing extra.
const memos = new Map<string, { at: number; v: string; doc: unknown }>();
const MEMO_MS = 20_000;

const hits = new Map<string, number[]>();

export async function GET(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim(), now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000); hits.set(ip, [...recent, now]);
  if (recent.length >= 40) return NextResponse.json({ error: "slow down" }, { status: 429 });
  const params = new URL(req.url).searchParams;
  const want = params.get("v") || "", scope = params.get("scope") === "auto" ? "auto" : "items";
  const headers = { "cache-control": "public, max-age=0, s-maxage=10, stale-while-revalidate=40" };

  // 1) One read decides whether anything changed at all.
  const stamp = await getMetaVersion();
  if (stamp && want === stamp) return NextResponse.json({ unchanged: true, v: stamp }, { headers });

  // 2) Same answer, still warm in this instance.
  const memo = memos.get(scope);
  if (memo && Date.now() - memo.at < MEMO_MS && (!stamp || memo.v === stamp)) {
    return NextResponse.json({ v: memo.v, ...(memo.doc as object) }, { headers });
  }

  const body = scope === "auto" ? { auto: await getAutoApply() } : { items: await getApplications() };
  const v = stamp || createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  memos.set(scope, { at: Date.now(), v, doc: body });
  return NextResponse.json({ v, ...body }, { headers });
}
