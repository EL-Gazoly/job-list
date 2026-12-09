import { createHash } from "node:crypto";

const env = () => ({
  ep: process.env.APPWRITE_ENDPOINT, proj: process.env.APPWRITE_PROJECT_ID,
  db: process.env.APPWRITE_DATABASE_ID || "jobhunt", key: process.env.APPWRITE_API_KEY,
});
export const configured = () => { const e = env(); return Boolean(e.ep && e.proj && e.key); };
export const docId = (s: string) => createHash("sha1").update(s.toLowerCase()).digest("hex").slice(0, 32);

export async function aw<T = unknown>(method: string, p: string, body?: unknown, revalidate?: number): Promise<T> {
  const e = env();
  // GETs must be prerender-safe: `cache: "no-store"` makes the ISR page throw during the
  // static render ("Dynamic server usage") and silently fall back to the bundled snapshot.
  // A short revalidate window also cuts Appwrite reads.
  const r = await fetch(`${e.ep}${p}`, {
    method,
    ...(method === "GET" ? { next: { revalidate: revalidate ?? 15 } } : { cache: "no-store" }),
    headers: { "x-appwrite-project": e.proj!, "x-appwrite-key": e.key!, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message || `appwrite ${r.status}`), { status: r.status });
  return j as T;
}
export const dbPath = (table: string) => `/tablesdb/${env().db}/tables/${table}/rows`;
