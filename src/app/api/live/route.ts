import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getApplications, getAutoApply } from "@/lib/db";

const hits = new Map<string, number[]>();

export async function GET(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim(), now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000); hits.set(ip, [...recent, now]);
  if (recent.length >= 40) return NextResponse.json({ error: "slow down" }, { status: 429 });
  const [items, auto] = await Promise.all([getApplications(), getAutoApply()]);
  const body = { items, auto };
  const v = createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  const headers = { "cache-control": "no-store" };
  if (new URL(req.url).searchParams.get("v") === v) return NextResponse.json({ unchanged: true, v }, { headers });
  return NextResponse.json({ v, ...body }, { headers });
}
