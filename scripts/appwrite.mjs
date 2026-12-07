// Tiny Appwrite REST helper shared by the setup and sync scripts. Reads .env.local; never prints the key.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env.local");
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
export const DB = process.env.APPWRITE_DATABASE_ID || "jobhunt";
export const id = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 32);
export const appId = (company, role) => id(`${company}|${role}`.toLowerCase()); // MUST match the site: lowercase, so web-form and script rows are the same row
export async function aw(method, p, body) {
  const { APPWRITE_ENDPOINT: ep, APPWRITE_PROJECT_ID: proj, APPWRITE_API_KEY: key } = process.env;
  if (!ep || !proj || !key) throw new Error("missing APPWRITE_* env (see .env.local)");
  const r = await fetch(ep + p, { method, headers: { "x-appwrite-project": proj, "x-appwrite-key": key, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let j; try { j = JSON.parse(text); } catch { j = { message: text }; }
  if (!r.ok) { const e = new Error(`${method} ${p} -> ${r.status} ${j.message || ""}`); e.status = r.status; e.type = j.type; throw e; }
  return j;
}
