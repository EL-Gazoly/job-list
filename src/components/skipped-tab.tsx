"use client";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, Search, X, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Lead } from "@/components/lead";
import { Unlock } from "@/components/unlock";
import { clearCode, useCode } from "@/lib/useCode";

type Job = { id: string; company: string; title: string; location: string; route: string; url: string; reason: string; source: string; status: string; created: string };

export function SkippedTab() {
  const code = useCode();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!code) return;
    let on = true;
    const run = () => fetch("/api/skipped", { headers: { "x-access-code": code }, cache: "no-store" })
      .then((r) => (r.status === 401 ? Promise.reject(new Error("locked")) : r.json()))
      .then((j) => { if (on) { setErr(""); setJobs(j.jobs ?? []); } })
      .catch((e: Error) => { if (on) { if (e.message === "locked") { setErr("Wrong access code."); clearCode(); } else setErr("Could not load. Try again."); } });
    run();
    const t = setInterval(run, 15000);
    return () => { on = false; clearInterval(t); };
  }, [code]);

  const shown = useMemo(() => (jobs ?? []).filter((j) => !q || `${j.company} ${j.title} ${j.reason}`.toLowerCase().includes(q.toLowerCase())), [jobs, q]);
  async function act(j: Job, action: "approve" | "dismiss") {
    setBusy(j.id + action);
    const r = await fetch("/api/skipped", { method: "POST", headers: { "content-type": "application/json", "x-access-code": code }, body: JSON.stringify({ id: j.id, action }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    setBusy(null);
    if (!r.ok) { setNote(r.error || "Could not save"); return; }
    if (action === "dismiss") setJobs((cur) => (cur ?? []).filter((x) => x.id !== j.id)); else { setJobs((cur) => (cur ?? []).map((x) => (x.id === j.id ? { ...x, status: "queued" } : x))); setNote("Approved. The agent will take it first on its next run (within an hour). Hard rules still apply."); }
  }

  if (!code) return <Unlock what="The skipped jobs list" error={err} />;
  if (!jobs) return <p className="mt-10 text-center text-white/45"><Loader2 className="mx-auto size-5 animate-spin" /></p>;
  return (
    <section aria-label="Skipped jobs" className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 [overflow-wrap:anywhere]">
      <Lead value={jobs.length} label={jobs.length === 1 ? "job skipped" : "jobs skipped"}>Jobs the agent looked at and decided not to apply to, with the reason. If you disagree, press <b>Apply anyway</b>: it goes to the front of the queue. It still will not touch AI-restricted pages or CAPTCHAs.</Lead>
      <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company, role or reason…" aria-label="Search skipped jobs" className="h-10 rounded-xl border-white/10 bg-white/[0.04] pl-8" /></div>
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      {shown.length === 0 && <p className="py-16 text-center text-white/45">{jobs.length ? "Nothing matches." : "No skipped jobs recorded yet. They appear after the agent's next run."}</p>}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
        {shown.map((j) => (
          <li key={j.id}><Card className="h-full gap-2 rounded-2xl glass p-6">
            <div className="flex items-start justify-between gap-2"><h3 className="font-semibold leading-tight">{j.company}</h3>{j.status === "queued" ? <Badge variant="outline" className="border-sky-400/40 text-sky-300">Queued for agent</Badge> : null}</div>
            <p className="text-sm text-white/65">{j.title}</p>
            <p className="rounded-lg bg-white/[0.04] p-2 text-xs text-white/70"><span className="text-white/40">Skipped because: </span>{j.reason}</p>
            <p className="text-xs text-white/40">{[j.location, j.source].filter(Boolean).join(" · ")}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-1">
              {j.status === "skipped" && <Button size="sm" onClick={() => act(j, "approve")} disabled={!!busy}>{busy === j.id + "approve" ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />} Apply anyway</Button>}
              {j.url && <Button size="sm" variant="outline" onClick={() => window.open(j.url, "_blank", "noopener")}><ExternalLink className="size-4" /> Posting</Button>}
              {j.status === "skipped" && <Button size="sm" variant="ghost" className="text-white/50" onClick={() => act(j, "dismiss")} disabled={!!busy}><X className="size-4" /> Dismiss</Button>}
            </div>
          </Card></li>
        ))}
      </ul>
    </section>
  );
}
