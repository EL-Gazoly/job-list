// Tables/columns for: human-only packs, skipped jobs, and reply signals (assessment / interview invite).
import { aw, DB } from "./appwrite.mjs";
const exists = async (fn) => { try { await fn(); return true; } catch (e) { if (e.status === 404) return false; throw e; } };
// s = string(size), m = mediumtext
const NEW_TABLES = {
  packs: [["company", "s", 255], ["role", "s", 255], ["link", "s", 1000], ["route", "s", 20], ["visa", "s", 120], ["website", "s", 500], ["reason", "s", 500], ["apply_via", "s", 200], ["status", "s", 20], ["created", "s", 30], ["updated", "s", 30], ["cover_letter", "m"], ["answers", "m"], ["cv_md", "m"], ["cv_pdf", "m"]],
  skipped: [["company", "s", 255], ["title", "s", 300], ["location", "s", 255], ["route", "s", 20], ["url", "s", 1000], ["reason", "s", 500], ["source", "s", 40], ["status", "s", 20], ["created", "s", 30], ["note", "s", 200]],
};
const ADD_COLS = { applications: [["signal", "s", 30], ["signal_note", "s", 120], ["signal_at", "s", 30]] };
const ensure = async (t, cols) => {
  const have = new Set((await aw("GET", `/tablesdb/${DB}/tables/${t}/columns`)).columns.map((c) => c.key));
  for (const [key, kind, size] of cols) if (!have.has(key)) { await aw("POST", `/tablesdb/${DB}/tables/${t}/columns/${kind === "s" ? "string" : "mediumtext"}`, { key, required: false, ...(kind === "s" ? { size } : {}) }); console.log(" + column", `${t}.${key}`); }
  for (let i = 0; i < 60; i++) { const st = (await aw("GET", `/tablesdb/${DB}/tables/${t}/columns`)).columns.map((c) => c.status); if (st.every((s) => s === "available")) break; await new Promise((r) => setTimeout(r, 1000)); }
};
for (const [t, cols] of Object.entries(NEW_TABLES)) {
  if (!(await exists(() => aw("GET", `/tablesdb/${DB}/tables/${t}`)))) { await aw("POST", `/tablesdb/${DB}/tables`, { tableId: t, name: t, permissions: [], rowSecurity: false }); console.log("created table", t); }
  await ensure(t, cols);
}
for (const [t, cols] of Object.entries(ADD_COLS)) await ensure(t, cols);
console.log("v2 schema ready");
