import fallback from "@/data/applications.json";
import type { Application } from "@/components/board";
import { aw, configured, dbPath } from "@/lib/appwrite";

type Doc = { $id: string; company: string; role: string; region: string; status: string; applied_on: string; link: string; ask: string; notes: string; description: string; website: string; route: string; visa: string; signal: string; signal_note: string; $createdAt: string };

/** Applications from Appwrite when configured, else the bundled JSON snapshot. */
export async function getApplications(freshSeconds = 15): Promise<Application[]> {
  if (!configured()) return fallback as Application[];
  try {
    const out: Application[] = [];
    for (let offset = 0; ; offset += 100) {
      const q = [`{"method":"limit","values":[100]}`, `{"method":"offset","values":[${offset}]}`, `{"method":"orderDesc","attribute":"$createdAt"}`]
        .map((x) => `queries[]=${encodeURIComponent(x)}`).join("&");
      const { rows: documents } = await aw<{ rows: Doc[] }>("GET", `${dbPath("applications")}?${q}`, undefined, freshSeconds);
      out.push(...documents.map((d) => ({ id: d.$id, company: d.company, role: d.role, region: d.region || "abroad", status: d.status || "applied", date: d.applied_on || d.$createdAt.slice(0, 10), link: d.link, ask: d.ask, notes: d.notes, description: d.description, website: d.website, route: d.route, visa: d.visa, signal: d.signal, signalNote: d.signal_note })));
      if (documents.length < 100) break;
    }
    return out;
  } catch (e) {
    console.error("appwrite read failed, using snapshot", e);
    return fallback as Application[];
  }
}

/**
 * Cheap change token: ONE document read. Everything that mutates the board bumps it, so
 * /api/live can answer "nothing changed" without reading all 158 applications (~160 reads).
 */
export async function getMetaVersion(): Promise<string> {
  if (!configured()) return "";
  try {
    const m = await aw<{ updated?: string; rev?: string }>("GET", `${dbPath("settings")}/meta`, undefined, 5);
    return m.rev || m.updated || "";
  } catch { return ""; }
}

export async function bumpMeta(): Promise<void> {
  if (!configured()) return;
  const body = { data: { rev: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, updated: new Date().toISOString().slice(0, 19) } };
  try { await aw("PATCH", `${dbPath("settings")}/meta`, body); }
  catch { try { await aw("POST", dbPath("settings"), { rowId: "meta", ...body }); } catch { /* best effort */ } }
}

export type AutoSettings = { enabled: boolean; dailyCap: number; hourStart: number; hourEnd: number; state: string; lastCheck: string; sentToday: number };
export type AutoRun = { id: string; started: string; mode: string; status: string; reason: string; sentToday: string; cap: string; summary: string };

const num = (v: string | undefined, d: number) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);

export async function getAutoApply(freshSeconds = 15): Promise<{ settings: AutoSettings | null; runs: AutoRun[] }> {
  if (!configured()) return { settings: null, runs: [] };
  try {
    const s = await aw<Record<string, string>>("GET", `${dbPath("settings")}/auto`, undefined, freshSeconds);
    const q = [`{"method":"limit","values":[6]}`, `{"method":"orderDesc","attribute":"$createdAt"}`].map((x) => `queries[]=${encodeURIComponent(x)}`).join("&");
    const { rows } = await aw<{ rows: Record<string, string>[] }>("GET", `${dbPath("runs")}?${q}`, undefined, freshSeconds);
    return {
      settings: { enabled: s.enabled === "true", dailyCap: num(s.dailyCap, 3), hourStart: num(s.hourStart, 9), hourEnd: num(s.hourEnd, 21), state: s.state || "", lastCheck: s.last_check || "", sentToday: Number(s.sent_today) || 0 },
      runs: rows.map((r) => ({ id: r.$id, started: r.started, mode: r.mode, status: r.status, reason: r.reason, sentToday: r.sent_today, cap: r.cap, summary: r.summary })),
    };
  } catch (e) { console.error("auto-apply read failed", e); return { settings: null, runs: [] }; }
}
