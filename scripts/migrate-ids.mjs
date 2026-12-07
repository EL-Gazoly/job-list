// One-time: move application rows to the lowercase row-id scheme so web-form and script rows can never duplicate.
import { aw, DB, appId } from "./appwrite.mjs";
const T = `/tablesdb/${DB}/tables/applications/rows`;
const rows = []; for (let off = 0; ; off += 100) { const q = [`{"method":"limit","values":[100]}`, `{"method":"offset","values":[${off}]}`].map((x) => `queries[]=${encodeURIComponent(x)}`).join("&"); const { rows: r } = await aw("GET", `${T}?${q}`); rows.push(...r); if (r.length < 100) break; }
let moved = 0, same = 0;
for (const r of rows) {
  const nid = appId(r.company, r.role);
  if (nid === r.$id) { same++; continue; }
  const data = Object.fromEntries(["company", "role", "region", "status", "applied_on", "link", "ask", "notes", "description", "website", "route", "visa"].map((k) => [k, r[k] ?? ""]));
  try { await aw("POST", T, { rowId: nid, data }); } catch (e) { if (e.status === 409) await aw("PATCH", `${T}/${nid}`, { data }); else throw e; }
  await aw("DELETE", `${T}/${r.$id}`); moved++;
}
const after = await aw("GET", T + "?queries[]=" + encodeURIComponent('{"method":"limit","values":[100]}'));
console.log(`rows: ${rows.length} before; moved ${moved}, already correct ${same}; ${after.total} after`);
