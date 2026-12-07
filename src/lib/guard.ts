import { createHash, timingSafeEqual } from "node:crypto";

const sha = (s: string) => createHash("sha256").update(s).digest();
export const codeOk = (given: string) => { const c = process.env.APPLY_FORM_CODE; return Boolean(c) && timingSafeEqual(sha(given.slice(0, 200)), sha(c!)); };
export const headerCode = (req: Request) => req.headers.get("x-access-code") || "";
const hits = new Map<string, number[]>();
export const limited = (req: Request, bucket: string, max: number) => {
  const key = `${bucket}:${(req.headers.get("x-forwarded-for") || "x").split(",")[0].trim()}`, now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < 60_000); hits.set(key, [...recent, now]);
  return recent.length >= max;
};
export const HEX32 = /^[a-f0-9]{32}$/;
export const q = (...parts: string[]) => parts.map((x) => `queries[]=${encodeURIComponent(x)}`).join("&");
