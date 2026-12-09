// Tiny Convex helper shared by the Mac-side scripts. Talks to the deployment's HTTP actions
// (CONVEX_SITE_URL, see convex/http.ts) with the shared CONVEX_SERVER_KEY. Reads .env.local; never prints the key.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env.local");
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
export const id = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 32);
export const appId = (company, role) => id(`${company}|${role}`.toLowerCase()); // MUST match the site (src/lib/convex.ts docId)
async function cx(route, body) {
  const { CONVEX_SITE_URL: site, CONVEX_SERVER_KEY: key } = process.env;
  if (!site || !key) throw new Error("missing CONVEX_SITE_URL / CONVEX_SERVER_KEY (see .env.local)");
  const r = await fetch(site + route, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`${route} -> ${r.status} ${j.error || ""}`); e.status = /NOT_FOUND/.test(j.error || "") ? 404 : r.status; throw e; }
  return j;
}
export const list = (table, opts = {}) => cx("/list", { table, limit: 1000, ...opts });
export const get = (table, rowId) => cx("/get", { table, id: rowId });
/** insert or merge -> "created" | "updated" */
export const upsert = (table, rowId, data) => cx("/upsert", { table, id: rowId, data });
/** merge into an existing row, rejects with status 404 if missing */
export const patch = (table, rowId, data) => cx("/patch", { table, id: rowId, data });
export const upsertMany = (table, rows) => cx("/upsertMany", { table, rows });
