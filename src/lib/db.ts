import fallback from "@/data/applications.json";
import type { Application } from "@/components/board";
import { configured, get, list, upsert, type Row } from "@/lib/convex";
import { DELETED } from "@/lib/status";

/** Applications from Convex when configured, else the bundled JSON snapshot. */
export async function getApplications(_freshSeconds = 15): Promise<Application[]> {
  void _freshSeconds;
  if (!configured()) return fallback as Application[];
  try {
    const rows = await list("applications", { limit: 1000 });
    return rows.filter((d) => d.status !== DELETED).map((d) => ({ id: d.rowId, company: d.company, role: d.role, region: d.region || "abroad", status: d.status || "applied", date: d.applied_on || d.rowCreated.slice(0, 10), link: d.link, ask: d.ask, notes: d.notes, description: d.description, website: d.website, route: d.route, visa: d.visa, signal: d.signal, signalNote: d.signal_note })) as Application[];
  } catch (e) {
    console.error("convex read failed, using snapshot", e);
    return fallback as Application[];
  }
}

/**
 * Cheap change token: ONE document read. Everything that mutates the board bumps it, so
 * /api/live can answer "nothing changed" without reading all 158 applications (~160 reads).
 */
export async function getMetaVersion(): Promise<string> {
  if (!configured()) return "";
  try { const m = await get("settings", "meta"); return m?.rev || m?.updated || ""; } catch { return ""; }
}

export async function bumpMeta(): Promise<void> {
  if (!configured()) return;
  try { await upsert("settings", "meta", { rev: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, updated: new Date().toISOString().slice(0, 19) }); } catch { /* best effort */ }
}

export type AutoSettings = { enabled: boolean; dailyCap: number; hourStart: number; hourEnd: number; state: string; lastCheck: string; sentToday: number };
export type AutoRun = { id: string; started: string; mode: string; status: string; reason: string; sentToday: string; cap: string; summary: string };

const num = (v: string | undefined, d: number) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);

export async function getAutoApply(_freshSeconds = 15): Promise<{ settings: AutoSettings | null; runs: AutoRun[] }> {
  void _freshSeconds;
  if (!configured()) return { settings: null, runs: [] };
  try {
    const s: Row | null = await get("settings", "auto");
    if (!s) return { settings: null, runs: [] };
    const rows = await list("runs", { limit: 6 });
    return {
      settings: { enabled: s.enabled === "true", dailyCap: num(s.dailyCap, 3), hourStart: num(s.hourStart, 9), hourEnd: num(s.hourEnd, 21), state: s.state || "", lastCheck: s.last_check || "", sentToday: Number(s.sent_today) || 0 },
      runs: rows.map((r) => ({ id: r.rowId, started: r.started, mode: r.mode, status: r.status, reason: r.reason, sentToday: r.sent_today, cap: r.cap, summary: r.summary })),
    };
  } catch (e) { console.error("auto-apply read failed", e); return { settings: null, runs: [] }; }
}
