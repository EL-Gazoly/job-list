// Two-way sync between ~/agent-workspace/career and Appwrite.
//  push: applied.json -> applications table, jobs-inbox.json -> jobs table (upsert by deterministic row id)
//  pull: applications added through the web form -> merged into applied.json (so the fetcher skips them)
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { aw, DB, id, appId } from "./appwrite.mjs";
const career = path.join(os.homedir(), "agent-workspace", "career");
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(career, f), "utf8")); } catch { return d; } };
const T = (t) => `/tablesdb/${DB}/tables/${t}/rows`;
const upsert = async (table, rowId, data) => {
  try { await aw("POST", T(table), { rowId, data }); return "created"; }
  catch (e) { if (e.status === 409) { await aw("PATCH", `${T(table)}/${rowId}`, { data }); return "updated"; } throw e; }
};
const listAll = async (table) => {
  const out = [];
  for (let off = 0; ; off += 100) {
    const q = [`{"method":"limit","values":[100]}`, `{"method":"offset","values":[${off}]}`].map((x) => `queries[]=${encodeURIComponent(x)}`).join("&");
    const { rows } = await aw("GET", `${T(table)}?${q}`); out.push(...rows); if (rows.length < 100) break;
  }
  return out;
};
const clip = (v, n) => String(v ?? "").slice(0, n);

// ---- pull first (web-form entries into applied.json) ----
const local = read("applied.json", []);
const key = (a) => `${a.company}|${a.role}`.toLowerCase();
const known = new Set(local.map(key));
let pulled = 0, changed = 0;
for (const r of await listAll("applications")) {
  const a = { company: r.company, role: r.role, region: r.region || "abroad", status: r.status || "applied", date: r.applied_on || "", link: r.link || "", ask: r.ask || "", notes: r.notes || "", website: r.website || "", description: r.description || "", route: r.route || "", visa: r.visa || "", signal: r.signal || "", signal_note: r.signal_note || "", signal_at: r.signal_at || "" };
  if (!known.has(key(a))) { local.push(a); known.add(key(a)); pulled++; }
  else {                                            // already known locally: tags set on the site win (remote wins for status), fill blanks otherwise
    const mine = local.find((x) => key(x) === key(a));
    if (mine && a.status && mine.status !== a.status) { mine.status = a.status; changed++; }
    if (mine && (mine.signal || "") !== (a.signal || "")) { mine.signal = a.signal; mine.signal_note = a.signal_note; mine.signal_at = a.signal_at; changed++; }
    if (mine && !mine.route && a.route) mine.route = a.route;
    if (mine && !mine.visa && a.visa) mine.visa = a.visa;
  }
}
if (pulled || changed) fs.writeFileSync(path.join(career, "applied.json"), JSON.stringify(local, null, 1));

// ---- push ----
let created = 0, updated = 0;
for (const a of local) {
  const res = await upsert("applications", appId(a.company, a.role), {
    company: clip(a.company, 255), role: clip(a.role, 255), region: clip(a.region || "abroad", 20), status: clip(a.status || "applied", 30),
    applied_on: clip(a.date, 30), link: clip(a.link, 1000), ask: clip(a.ask, 100), notes: clip(a.notes, 2000),
    description: clip(a.description, 10000), website: clip(a.website, 500), route: clip(a.route, 20), visa: clip(a.visa, 120), signal: clip(a.signal, 30), signal_note: clip(a.signal_note, 120), signal_at: clip(a.signal_at, 30) });
  if (res === "created") created++; else updated++;
}
let jobs = 0;
for (const j of read("jobs-inbox.json", { jobs: [] }).jobs ?? []) {
  await upsert("jobs", id(j.id), { source: clip(j.source, 40), title: clip(j.title, 300), company: clip(j.company, 255), location: clip(j.location, 255), salary: clip(j.salary, 100), url: clip(j.url, 1000), posted: clip(j.posted, 60), applied_status: clip(j.applied_status, 30), fetched_at: new Date().toISOString().slice(0, 19) });
  jobs++;
}
console.log(`pulled ${pulled} from web, ${changed} status change(s) from the site, applications +${created} new / ${updated} updated, jobs ${jobs}`);
