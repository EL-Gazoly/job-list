// Mac-side reporter for the job site's "auto-apply" panel.
//   node scripts/auto-status.mjs pull                  settings <-> auto-apply.json (newer side wins)
//   node scripts/auto-status.mjs heartbeat "<state>"   update last check + today's sent count
//   node scripts/auto-status.mjs run <live|dry> <status> "<reason>" <summary-file>   append a run row
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { aw, DB, id } from "./appwrite.mjs";
const career = path.join(os.homedir(), "agent-workspace", "career");
const CFG = path.join(career, "auto-apply.json"), SENT = path.join(career, "sent.log");
const now = () => new Date().toISOString().slice(0, 19);
const S = `/tablesdb/${DB}/tables/settings/rows/auto`;
const clamp = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d; };
const sentToday = () => { const t = new Date().toLocaleDateString("sv"); try { return fs.readFileSync(SENT, "utf8").split("\n").filter((l) => l.startsWith(t) && l.includes(" SENT ")).length; } catch { return 0; } };
const [cmd, a, b, c, d] = process.argv.slice(2);

if (cmd === "pull") {
  const row = await aw("GET", S); const local = JSON.parse(fs.readFileSync(CFG, "utf8"));
  const remoteAt = Date.parse(row.updated + "Z") || 0, localAt = fs.statSync(CFG).mtimeMs;
  if (localAt > remoteAt + 1000) {                                   // local edit is newer: push it to the site
    await aw("PATCH", S, { data: { enabled: String(local.enabled), dailyCap: String(local.dailyCap), hourStart: String(local.hoursLocal[0]), hourEnd: String(local.hoursLocal[1]), updated: now() } });
    console.log("settings: pushed local file to site");
  } else {                                                           // site edit is newer: apply it locally
    const next = { ...local, enabled: row.enabled === "true", dailyCap: clamp(row.dailyCap, 1, 100, local.dailyCap), hoursLocal: [clamp(row.hourStart, 0, 23, 9), clamp(row.hourEnd, 1, 24, 21)] };
    if (JSON.stringify(next) !== JSON.stringify(local)) { fs.writeFileSync(CFG, JSON.stringify(next, null, 2)); await aw("PATCH", S, { data: { state: "settings changed from the site, in effect now" } });
    try { await aw("PATCH", `/tablesdb/${DB}/tables/settings/rows/meta`, { data: { rev: Date.now().toString(36) } }); } catch { /* token is an optimisation */ }
    console.log("settings: applied site changes", JSON.stringify({ enabled: next.enabled, cap: next.dailyCap, hours: next.hoursLocal })); }
    else console.log("settings: in sync");
  }
} else if (cmd === "heartbeat") {
  await aw("PATCH", S, { data: { state: String(a || "").slice(0, 200), last_check: now(), sent_today: String(sentToday()) } }); console.log("heartbeat ok");
} else if (cmd === "run") {
  // args: run <mode> <status> <reason> <summary-file>
  const reason = c || "", file = d;
  const summary = file && fs.existsSync(file) ? fs.readFileSync(file, "utf8").slice(0, 15000) : "";
  const cfg = JSON.parse(fs.readFileSync(CFG, "utf8")), started = now();
  await aw("POST", `/tablesdb/${DB}/tables/runs/rows`, { rowId: id("run|" + started + Math.random()), data: { started, mode: a, status: b, reason: String(reason).slice(0, 200), sent_today: String(sentToday()), cap: String(cfg.dailyCap), summary } }); console.log("run logged");
} else { console.error("usage: pull | heartbeat <state> | run <mode> <status> <reason> <summary-file>"); process.exit(2); }
