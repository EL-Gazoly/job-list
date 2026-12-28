"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, CalendarClock, Globe2, Inbox, ListChecks, Mail, MapPin, Plane, Search, SkipForward, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Toggle } from "@/components/ui/toggle";
import { AddForm } from "@/components/add-form";
import { AutoPanel } from "@/components/auto-panel";
import { Hero } from "@/components/hero";
import { JobDialog } from "@/components/job-dialog";
import { HumanTab } from "@/components/human-tab";
import { Pipeline } from "@/components/pipeline";
import { SkippedTab } from "@/components/skipped-tab";
import { daysSince, FOLLOW_UP_DAYS } from "@/lib/followup";
import { DELETED, STATUSES, statusLabel, statusStyle } from "@/lib/status";
import type { AutoRun, AutoSettings } from "@/lib/db";

export type Application = {
  id: string | number; company: string; role: string; region: "egypt" | "abroad" | string;
  status: string; signal?: string; signalNote?: string; route?: string; visa?: string; date?: string; link?: string; ask?: string; notes?: string; description?: string; website?: string;
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "egypt", label: "Egypt" },
  { value: "europe", label: "Europe" },
  { value: "canada", label: "Canada" },
  { value: "australia", label: "Australia" },
  { value: "other", label: "Elsewhere" },
];
const ROUTE_LABEL: Record<string, string> = { egypt: "Egypt", europe: "Europe", canada: "Canada", australia: "Australia", other: "Abroad" };
const needsFollow = (a: { status: string; date?: string }) => { const d = daysSince(a.date); return a.status === "applied" && d !== null && d >= FOLLOW_UP_DAYS; };
const routeOf = (a: { route?: string; region: string }) =>
  a.route && ["egypt", "europe", "canada", "australia"].includes(a.route) ? a.route : a.region === "egypt" ? "egypt" : "other";

type Auto = { settings: AutoSettings | null; runs: AutoRun[] };

function LiveDot({ at, ok }: { at: number; ok: boolean }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((now - at) / 1000));
  return (
    <span className="inline-flex items-center gap-2 text-xs text-white/50" role="status" aria-live="off">
      <span className={`size-2 rounded-full ${ok ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`} />
      {ok ? `Live · updated ${s < 2 ? "just now" : `${s}s ago`}` : "Reconnecting…"}
    </span>
  );
}

export function Board({ items: initialItems, auto: initialAuto }: { items: Application[]; auto?: Auto }) {
  const [items, setItems] = useState(initialItems);
  const [auto, setAuto] = useState(initialAuto);
  const [ok, setOk] = useState(true);
  const [updated, setUpdated] = useState(() => Date.now());
  const [fresh, setFresh] = useState<string[]>([]);
  const ver = useRef("");
  const known = useRef(new Set(initialItems.map((a) => String(a.id))));

  // Polling cadence: the free plan charges per document read, and each data refresh reads
  // ~158 rows. 60s idle is plenty for a job board; after an action, refresh fast for a minute.
  const fastUntil = useRef(0);
  useEffect(() => {
    let alive = true; let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch(`/api/live?v=${ver.current}`, { cache: "no-store" });
          if (!r.ok) throw new Error(String(r.status));
          const j = await r.json();
          if (!alive) return;
          if (!j.unchanged) {
            const added = (j.items as Application[]).map((a) => String(a.id)).filter((id) => !known.current.has(id));
            (j.items as Application[]).forEach((a) => known.current.add(String(a.id)));
            setItems(j.items); setAuto(j.auto);
            if (added.length) { setFresh(added); setTimeout(() => alive && setFresh([]), 9000); }
          }
          ver.current = j.v; setOk(true); setUpdated(Date.now());
        } catch { if (alive) setOk(false); }
      }
      const fast = Date.now() < fastUntil.current;
      if (alive) timer = setTimeout(tick, fast ? 4000 : 60000);
    };
    const onVis = () => { if (document.visibilityState === "visible") { ver.current = ""; tick(); } };
    document.addEventListener("visibilitychange", onVis);
    timer = setTimeout(tick, 3000);
    return () => { alive = false; clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [visaOnly, setVisaOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [followOnly, setFollowOnly] = useState(false);
  const [tab, setTab] = useState<"applications" | "pipeline" | "human" | "skipped">("applications");
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((a) =>
      (filter === "all" || routeOf(a) === filter) &&
      (!visaOnly || Boolean(a.visa)) &&
      (statusFilter === "all" || a.status === statusFilter) &&
      (!followOnly || needsFollow(a)) &&
      (!needle || `${a.company} ${a.role}`.toLowerCase().includes(needle)));
  }, [items, filter, q, visaOnly, statusFilter, followOnly]);

  const dueCount = items.filter(needsFollow).length;
  const companies = new Set(items.map((a) => a.company)).size;
  const egypt = items.filter((a) => a.region === "egypt").length;
  const rejected = items.filter((a) => a.status === "rejected").length;
  const assessments = items.filter((a) => a.status === "assessment" || a.signal === "assessment").length;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#07070b] text-white">
      {/* keeps scrolled content from showing through the iPhone status bar / notch */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-[#07070b]" />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(80%_80%_at_50%_100%,rgb(255_157_92/0.14),transparent)]" />
      <Hero
        items={items} followUps={dueCount} action={<AddForm />}
        stats={[
          { label: "Applications", value: items.length }, { label: "Companies", value: companies }, { label: "Assessments", value: assessments },
          { label: "In Egypt", value: egypt }, { label: "Abroad", value: items.length - egypt }, { label: "Rejected", value: rejected },
        ]}
      />

      <div className="relative mx-auto max-w-6xl pb-[calc(6rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))] sm:pr-[max(2rem,env(safe-area-inset-right))]">
        {auto ? <AutoPanel key={`${auto.settings?.enabled}-${auto.settings?.dailyCap}-${auto.settings?.hourStart}-${auto.settings?.hourEnd}`} settings={auto.settings} runs={auto.runs} /> : null}

        <nav aria-label="Sections" className="mt-8 flex flex-wrap gap-2">
          {([["applications", "Applications", ListChecks], ["pipeline", "Pipeline", BarChart3], ["human", "Human-only", Inbox], ["skipped", "Skipped", SkipForward]] as const).map(([k, label, Icon]) => (
            <button key={k} onClick={() => setTab(k)} aria-current={tab === k ? "page" : undefined} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm transition-colors ${tab === k ? "border-white bg-white text-black" : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"}`}><Icon className="size-4" /> {label}</button>
          ))}
        </nav>
        {tab === "pipeline" && <Pipeline items={items} />}
        {tab === "human" && <HumanTab />}
        {tab === "skipped" && <SkippedTab />}
        {tab === "applications" && (<>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
            <Input
              value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company or role…"
              aria-label="Search applications" className="h-10 rounded-xl border-white/10 bg-white/[0.04] pl-8 placeholder:text-white/35"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            value={[filter]} onValueChange={(v) => v[0] && setFilter(v[0])} variant="outline"
            aria-label="Filter by region" className="flex-wrap self-start"
          >
            {FILTERS.map((f) => (
              <ToggleGroupItem key={f.value} value={f.value} className="px-4 data-[pressed]:bg-white data-[pressed]:text-black">
                {f.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Toggle pressed={visaOnly} onPressedChange={setVisaOnly} variant="outline" aria-label="Only jobs with visa or relocation support" className="px-4 data-[pressed]:border-fuchsia-400/60 data-[pressed]:bg-fuchsia-400/15 data-[pressed]:text-fuchsia-200">
            <Plane className="size-4" /> Visa / relocation
          </Toggle>
          <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 glass rounded-lg px-4 text-sm">
            <option value="all">Any status</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <Toggle pressed={followOnly} onPressedChange={setFollowOnly} variant="outline" aria-label="Only jobs that need a follow-up" className="px-4 data-[pressed]:border-amber-400/60 data-[pressed]:bg-amber-400/15 data-[pressed]:text-amber-200">
            <CalendarClock className="size-4" /> Follow up{dueCount ? ` (${dueCount})` : ""}
          </Toggle>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-white/45" aria-live="polite">{shown.length} of {items.length} shown</p><LiveDot at={updated} ok={ok} /></div>

        <motion.ul layout className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {shown.map((a, i) => (
              <motion.li
                key={a.id} layout className="min-w-0"
                initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35, delay: Math.min(i, 12) * 0.03 }}
                whileHover={{ y: -3 }}
              >
                <Card role="button" tabIndex={0} aria-label={`${a.company}, ${a.role}. Open details`} onClick={() => setOpenId(String(a.id))} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setOpenId(String(a.id)); } }} className="h-full min-w-0 cursor-pointer break-words gap-4 rounded-2xl glass p-6 backdrop-blur transition-colors hover:border-white/25 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ambient">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="min-w-0 text-xl font-semibold leading-tight [overflow-wrap:anywhere]">{a.company}{fresh.includes(String(a.id)) && <Badge className="ml-2 align-middle bg-ambient text-black">New</Badge>}</h2>
                    <Badge variant="outline" className={`shrink-0 ${statusStyle(a.status)}`}>{statusLabel(a.status)}</Badge>
                  </div>
                  <p className="text-sm leading-snug text-white/65 [overflow-wrap:anywhere]">{a.role}</p>
                  {(a.signal || needsFollow(a)) ? (
                    <div className="flex flex-wrap gap-2">
                      {a.signal ? <Badge variant="outline" className="h-auto max-w-full gap-1 whitespace-normal border-orange-400/40 text-left text-orange-300 [overflow-wrap:anywhere]"><Mail className="size-3" /> {a.signal === "assessment" ? "Assessment received" : "Interview invite"}{a.signalNote ? ` · ${a.signalNote}` : ""}</Badge> : null}
                      {needsFollow(a) ? <Badge variant="outline" className="gap-1 border-amber-400/40 text-amber-300"><CalendarClock className="size-3" /> Follow up · {daysSince(a.date)}d</Badge> : null}
                    </div>
                  ) : null}
                  {a.visa ? <Badge variant="outline" className="h-auto max-w-full gap-1 whitespace-normal border-fuchsia-400/40 text-left text-fuchsia-300 [overflow-wrap:anywhere]"><Plane className="size-3 shrink-0" /> {a.visa}</Badge> : null}
                  {a.website ? (
                    <a href={a.website} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex max-w-full items-center gap-1 text-xs text-white/55 hover:text-white [&>span]:truncate">
                      <Globe2 className="size-3 shrink-0" /> <span>{a.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span>
                    </a>
                  ) : null}
                  <div className="mt-auto flex items-center justify-between pt-2 text-xs text-white/45">
                    <span className="inline-flex items-center gap-2">
                      {a.region === "egypt" ? <MapPin className="size-4" /> : <Globe2 className="size-4" />}
                      {ROUTE_LABEL[routeOf(a)]}{a.ask ? ` · ${a.ask}` : ""}
                    </span>
                    {a.link ? (
                      <a href={a.link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-ambient hover:text-ambient/80" aria-label={`Open ${a.company} posting`}>
                        Posting <ExternalLink className="size-3" />
                      </a>
                    ) : a.date ? <span>{a.date}</span> : null}
                  </div>
                </Card>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>

        {shown.length === 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-16 text-center text-white/45">
            Nothing matches. Try a different search.
          </motion.p>
        )}
        </>)}
      </div>
    <JobDialog job={items.find((x) => String(x.id) === openId) ?? null} onClose={() => setOpenId(null)} onPatch={(id, patch) => {
      if (patch.status === DELETED) { setOpenId(null); setItems((cur) => cur.filter((x) => String(x.id) !== id)); return; }
      setItems((cur) => cur.map((x) => (String(x.id) === id ? { ...x, ...patch } : x)));
    }} />
    </main>
  );
}
