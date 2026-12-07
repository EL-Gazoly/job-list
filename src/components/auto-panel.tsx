"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bot, ChevronDown, Clock, Loader2, Minus, Pause, Play, Plus, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AutoRun, AutoSettings } from "@/lib/db";

const ago = (iso: string) => {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - Date.parse(iso + "Z")) / 1000);
  if (s < 90) return "just now"; if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 129600) return `${Math.round(s / 3600)} h ago`; return `${Math.round(s / 86400)} d ago`;
};
const RUN_STYLE: Record<string, string> = { ok: "border-emerald-400/40 text-emerald-300", error: "border-rose-400/40 text-rose-300" };

export function AutoPanel({ settings, runs }: { settings: AutoSettings | null; runs: AutoRun[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [openRun, setOpenRun] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(settings?.enabled ?? true);
  const [cap, setCap] = useState(settings?.dailyCap ?? 3);
  const [h0, setH0] = useState(settings?.hourStart ?? 9);
  const [h1, setH1] = useState(settings?.hourEnd ?? 21);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!settings) return null;

  const pct = Math.min(100, Math.round((settings.sentToday / Math.max(1, settings.dailyCap)) * 100));
  const capped = settings.sentToday >= settings.dailyCap;
  const status = !settings.enabled ? { t: "Paused", c: "border-amber-400/40 text-amber-300", dot: "bg-amber-400" }
    : capped ? { t: "Daily cap reached", c: "border-sky-400/40 text-sky-300", dot: "bg-sky-400" }
    : { t: "Active", c: "border-emerald-400/40 text-emerald-300", dot: "bg-emerald-400" };

  async function save(patch: Record<string, unknown>) {
    setMsg(""); setBusy(true);
    try {
      const r = await fetch("/api/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...patch, code }) });
      const j = await r.json();
      if (!j.ok) { setMsg(j.error || "Could not save"); return; }
      setMsg("Saved. Takes effect at the next run (within an hour)."); router.refresh();
    } catch { setMsg("Network error."); } finally { setBusy(false); }
  }

  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.45 }} aria-label="Auto-apply status" className="mt-6">
      <Card className="gap-4 rounded-2xl border-white/10 bg-white/[0.035] p-5 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-white/5"><Bot className="size-5 text-indigo-300" /></div>
            <div>
              <h2 className="font-semibold">Auto-apply</h2>
              <p className="text-xs text-white/50">Agent applies for you while you sleep</p>
            </div>
          </div>
          <Badge variant="outline" className={`gap-2 ${status.c}`}>
            <span className={`size-2 rounded-full ${status.dot} ${settings.enabled && !capped ? "animate-pulse" : ""}`} />{status.t}
          </Badge>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="text-white/70">Today</span>
            <span className="tabular-nums"><b className="text-lg">{settings.sentToday}</b><span className="text-white/50"> / {settings.dailyCap} applications</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={settings.sentToday} aria-valuemin={0} aria-valuemax={settings.dailyCap} aria-label="Applications sent today">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: 0.5 }} />
          </div>
        </div>

        <dl className="grid gap-2 text-xs sm:grid-cols-3">
          <div className="rounded-xl bg-white/[0.04] p-3"><dt className="flex items-center gap-1.5 text-white/45"><Clock className="size-3" /> Last check</dt><dd className="mt-0.5 text-sm">{ago(settings.lastCheck)}</dd></div>
          <div className="rounded-xl bg-white/[0.04] p-3 sm:col-span-2"><dt className="text-white/45">Status</dt><dd className="mt-0.5 text-sm">{settings.state || "waiting"}</dd></div>
          <div className="rounded-xl bg-white/[0.04] p-3 sm:col-span-3"><dt className="text-white/45">Runs every hour, 2 to 4 applications per run, between</dt><dd className="mt-0.5 text-sm">{settings.hourStart === 0 && settings.hourEnd === 24 ? "all day, 24 hours (Cairo time)" : `${settings.hourStart}:00 and ${settings.hourEnd}:00 Cairo time`}</dd></div>
        </dl>

        {runs.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-white/45">Recent runs</h3>
            <ul className="space-y-1.5">
              {runs.map((r) => (
                <li key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03]">
                  <button className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm" aria-expanded={openRun === r.id} onClick={() => setOpenRun(openRun === r.id ? null : r.id)}>
                    <span className="text-white/50">{ago(r.started)}</span>
                    {r.mode === "dry" && <Badge variant="outline" className="border-violet-400/40 text-violet-300">dry run</Badge>}
                    <Badge variant="outline" className={RUN_STYLE[r.status] ?? ""}>{r.status}</Badge>
                    <span className="min-w-0 flex-1 truncate text-white/60">{r.reason}</span>
                    <ChevronDown className={`size-4 text-white/40 transition-transform ${openRun === r.id ? "rotate-180" : ""}`} />
                  </button>
                  {openRun === r.id && <pre className="max-h-56 overflow-auto whitespace-pre-wrap border-t border-white/10 px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-white/65">{r.summary || "No details."}</pre>}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <Button variant="ghost" size="sm" className="-ml-2 text-white/60" onClick={() => setOpen(!open)} aria-expanded={open}><Settings2 className="size-4" /> Options</Button>
          {open && (
            <div className="mt-2 grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant={enabled ? "outline" : "default"} onClick={() => { const v = !enabled; setEnabled(v); save({ enabled: v }); }} disabled={busy || !code}>
                  {enabled ? <><Pause className="size-4" /> Pause auto-apply</> : <><Play className="size-4" /> Resume auto-apply</>}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-white/60">Daily cap</span>
                <Button size="icon" variant="outline" aria-label="Lower cap" onClick={() => setCap(Math.max(1, cap - 1))}><Minus className="size-4" /></Button>
                <span className="w-6 text-center tabular-nums">{cap}</span>
                <Button size="icon" variant="outline" aria-label="Raise cap" onClick={() => setCap(Math.min(100, cap + 1))}><Plus className="size-4" /></Button>
                <span className="ml-3 text-white/60">Hours</span>
                <select aria-label="Start hour" value={h0} onChange={(e) => setH0(+e.target.value)} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5">{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{i}:00</option>)}</select>
                <span className="text-white/40">to</span>
                <select aria-label="End hour" value={h1} onChange={(e) => setH1(+e.target.value)} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5">{Array.from({ length: 24 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}:00</option>)}</select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Access code" aria-label="Access code" className="h-10 max-w-48 border-white/10 bg-black/30" />
                <Button onClick={() => save({ dailyCap: cap, hourStart: h0, hourEnd: h1 })} disabled={busy || !code || h1 <= h0}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} Save cap and hours</Button>
              </div>
              {h1 <= h0 && <p className="text-xs text-rose-400">End hour must be after the start hour.</p>}
              {msg && <p role="status" className="text-xs text-white/60">{msg}</p>}
            </div>
          )}
        </div>
      </Card>
    </motion.section>
  );
}
