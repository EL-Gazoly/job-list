// Set a job's status in Appwrite AND in applied.json (so the next sync never reverts it).
// Usage: node scripts/set-status.mjs "<company>" "<role>" <status> ["<note to append>"]
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { aw, DB, appId } from "./appwrite.mjs";
const [company, role, status, note] = process.argv.slice(2);
if (!company || !role || !status) { console.error('usage: set-status.mjs "<company>" "<role>" <status> ["<note>"]'); process.exit(2); }
const file = path.join(os.homedir(), "agent-workspace/career/applied.json");
const list = JSON.parse(fs.readFileSync(file, "utf8"));
const k = (x) => `${x.company}|${x.role}`.toLowerCase();
const e = list.find((x) => k(x) === `${company}|${role}`.toLowerCase());
if (!e) { console.error("job not in applied.json"); process.exit(3); }
e.status = status; if (note) e.notes = [e.notes, note].filter(Boolean).join(" | ");
fs.writeFileSync(file, JSON.stringify(list, null, 1));
await aw("PATCH", `/tablesdb/${DB}/tables/applications/rows/${appId(e.company, e.role)}`, { data: { status, ...(note ? { notes: String(e.notes).slice(0, 2000) } : {}) } });
console.log(`status set: ${e.company} | ${e.role} -> ${status}`);
