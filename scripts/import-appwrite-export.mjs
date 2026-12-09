// One-time import of the Appwrite data we salvaged (migration-export/*.json, taken from the Next
// fetch cache) into Convex, topped up from ~/agent-workspace/career (applied.json, jobs-inbox.json).
// Safe to re-run: rows are upserted by their old Appwrite id. Cached/exported rows win over local ones.
//   node scripts/import-appwrite-export.mjs --dry-run     show counts only
//   node scripts/import-appwrite-export.mjs               push to Convex
// When Appwrite reads work again, drop fresh dumps (same JSON shape: array of rows with $id/$createdAt)
// into migration-export/<table>.json and re-run; existing rows are merged, nothing is duplicated.
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { appId, id, upsertMany } from "./convex.mjs";
const dry = process.argv.includes("--dry-run");
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "migration-export");
const career = path.join(os.homedir(), "agent-workspace", "career");
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const clip = (v, n) => String(v ?? "").slice(0, n);
const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k, v]) => !k.startsWith("$") && typeof v === "string"));
const fromExport = (table) => readJ(path.join(dir, `${table}.json`), []).map((r) => ({ id: r.$id, created: r.$createdAt, data: strip(r) }));

const plan = {};
// applications: export first, then anything only in applied.json (newer than the cache)
plan.applications = fromExport("applications");
const have = new Set(plan.applications.map((r) => r.id));
for (const a of readJ(path.join(career, "applied.json"), [])) {
  const rid = appId(a.company, a.role); if (have.has(rid)) continue; have.add(rid);
  plan.applications.push({ id: rid, created: a.date ? `${a.date}T00:00:00.000Z` : undefined, data: { company: clip(a.company, 255), role: clip(a.role, 255), region: clip(a.region || "abroad", 20), status: clip(a.status || "applied", 30), applied_on: clip(a.date, 30), link: clip(a.link, 1000), ask: clip(a.ask, 100), notes: clip(a.notes, 2000), description: clip(a.description, 10000), website: clip(a.website, 500), route: clip(a.route, 20), visa: clip(a.visa, 120), signal: clip(a.signal, 30), signal_note: clip(a.signal_note, 120), signal_at: clip(a.signal_at, 30) } });
}
plan.jobs = fromExport("jobs");
const haveJ = new Set(plan.jobs.map((r) => r.id));
for (const j of readJ(path.join(career, "jobs-inbox.json"), { jobs: [] }).jobs ?? []) {
  const rid = id(j.id); if (haveJ.has(rid)) continue; haveJ.add(rid);
  plan.jobs.push({ id: rid, created: j.fetched_at ? `${j.fetched_at}Z` : undefined, data: { source: clip(j.source, 40), title: clip(j.title, 300), company: clip(j.company, 255), location: clip(j.location, 255), salary: clip(j.salary, 100), url: clip(j.url, 1000), posted: clip(j.posted, 60), applied_status: clip(j.applied_status, 30), fetched_at: clip(j.fetched_at, 30) } });
}
for (const t of ["packs", "skipped", "runs", "settings"]) plan[t] = fromExport(t);

for (const [table, rows] of Object.entries(plan)) {
  let created = 0, updated = 0;
  if (!dry) for (let i = 0; i < rows.length; i += 25) { const r = await upsertMany(table, rows.slice(i, i + 25)); created += r.created; updated += r.updated; }
  console.log(`${table.padEnd(13)} ${String(rows.length).padStart(4)} rows${dry ? " (dry run)" : `  +${created} new / ${updated} updated`}`);
}
