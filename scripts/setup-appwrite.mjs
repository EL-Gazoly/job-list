import { aw, DB } from "./appwrite.mjs";
const exists = async (fn) => { try { await fn(); return true; } catch (e) { if (e.status === 404) return false; throw e; } };
const S = (key, size, required = false) => ({ key, size, required });

const SCHEMA = {
  applications: [S("company", 255, true), S("role", 255, true), S("region", 20), S("status", 30), S("applied_on", 30), S("link", 1000), S("ask", 100), S("notes", 2000), S("description", 10000), S("website", 500), S("route", 20), S("visa", 120)],
  jobs: [S("source", 40), S("title", 300), S("company", 255), S("location", 255), S("salary", 100), S("url", 1000), S("posted", 60), S("applied_status", 30), S("fetched_at", 40)],
};

if (!(await exists(() => aw("GET", `/tablesdb/${DB}`)))) { await aw("POST", "/tablesdb", { databaseId: DB, name: "Job Hunt" }); console.log("created database", DB); }
for (const [col, attrs] of Object.entries(SCHEMA)) {
  if (!(await exists(() => aw("GET", `/tablesdb/${DB}/tables/${col}`)))) {
    await aw("POST", `/tablesdb/${DB}/tables`, { tableId: col, name: col, permissions: [], rowSecurity: false }); console.log("created table", col);
  }
  const have = new Set((await aw("GET", `/tablesdb/${DB}/tables/${col}/columns`)).columns.map((a) => a.key));
  for (const a of attrs) if (!have.has(a.key)) {
    await aw("POST", `/tablesdb/${DB}/tables/${col}/columns/string`, { key: a.key, size: a.size, required: a.required, ...(a.required ? {} : { default: "" }) }); console.log(" + column", col + "." + a.key);
  }
  for (let i = 0; i < 30; i++) {  // wait until every attribute is available
    const st = (await aw("GET", `/tablesdb/${DB}/tables/${col}/columns`)).columns.map((a) => a.status);
    if (st.every((s) => s === "available")) break; await new Promise((r) => setTimeout(r, 1000));
  }
}
console.log("schema ready");
