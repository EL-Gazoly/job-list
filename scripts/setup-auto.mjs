import { aw, DB } from "./appwrite.mjs";
const exists = async (fn) => { try { await fn(); return true; } catch (e) { if (e.status === 404) return false; throw e; } };
const SCHEMA = {
  runs: [["started", "s", 30], ["mode", "s", 10], ["status", "s", 20], ["reason", "s", 200], ["sent_today", "s", 6], ["cap", "s", 6], ["summary", "m"]],
  settings: [[ "rev", "s", 40], ["enabled", "s", 6], ["dailyCap", "s", 6], ["hourStart", "s", 4], ["hourEnd", "s", 4], ["state", "s", 200], ["last_check", "s", 30], ["sent_today", "s", 6], ["updated", "s", 30]],
};
for (const [t, cols] of Object.entries(SCHEMA)) {
  if (!(await exists(() => aw("GET", `/tablesdb/${DB}/tables/${t}`)))) { await aw("POST", `/tablesdb/${DB}/tables`, { tableId: t, name: t, permissions: [], rowSecurity: false }); console.log("created table", t); }
  const have = new Set((await aw("GET", `/tablesdb/${DB}/tables/${t}/columns`)).columns.map((c) => c.key));
  for (const [key, kind, size] of cols) if (!have.has(key)) { await aw("POST", `/tablesdb/${DB}/tables/${t}/columns/${kind === "s" ? "string" : "mediumtext"}`, { key, required: false, ...(kind === "s" ? { size } : {}) }); console.log(" + column", `${t}.${key}`); }
  for (let i = 0; i < 40; i++) { const st = (await aw("GET", `/tablesdb/${DB}/tables/${t}/columns`)).columns.map((c) => c.status); if (st.every((s) => s === "available")) break; await new Promise((r) => setTimeout(r, 1000)); }
}
// seed the settings row from the local config
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const cfg = JSON.parse(fs.readFileSync(path.join(os.homedir(), "agent-workspace/career/auto-apply.json"), "utf8"));
const data = { enabled: String(cfg.enabled), dailyCap: String(cfg.dailyCap), hourStart: String(cfg.hoursLocal[0]), hourEnd: String(cfg.hoursLocal[1]), state: "not run yet", last_check: "", sent_today: "0", updated: new Date().toISOString().slice(0, 19) };
try { await aw("POST", `/tablesdb/${DB}/tables/settings/rows`, { rowId: "auto", data }); console.log("seeded settings"); } catch (e) { if (e.status !== 409) throw e; console.log("settings already present"); }
console.log("auto tables ready");
