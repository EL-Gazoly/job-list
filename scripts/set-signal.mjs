// Set/clear an email signal on a job (assessment | interview-invite) in Appwrite AND applied.json.
// Usage: node scripts/set-signal.mjs "<company>" "<role>" <assessment|interview-invite|clear> ["<short deadline note>"]
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { aw, DB, appId } from "./appwrite.mjs";
const [company, role, signal, note] = process.argv.slice(2);
if (!company || !role || !signal) { console.error('usage: set-signal.mjs "<company>" "<role>" <signal|clear> ["<note>"]'); process.exit(2); }
const file = path.join(os.homedir(), "agent-workspace/career/applied.json"); const list = JSON.parse(fs.readFileSync(file, "utf8"));
const e = list.find((x) => `${x.company}|${x.role}`.toLowerCase() === `${company}|${role}`.toLowerCase()); if (!e) { console.error("job not in applied.json"); process.exit(3); }
const clear = signal === "clear"; const at = new Date().toISOString().slice(0, 19);
Object.assign(e, { signal: clear ? "" : signal, signal_note: clear ? "" : (note || "").slice(0, 120), signal_at: clear ? "" : at });
fs.writeFileSync(file, JSON.stringify(list, null, 1));
await aw("PATCH", `/tablesdb/${DB}/tables/applications/rows/${appId(e.company, e.role)}`, { data: { signal: e.signal, signal_note: e.signal_note, signal_at: e.signal_at } });
console.log(`signal ${clear ? "cleared" : "set"}: ${e.company} | ${e.role}${clear ? "" : " -> " + signal}`);
