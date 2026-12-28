"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, ClipboardCopy, ExternalLink, Globe2, Loader2, Mail, MapPin, Plane, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DELETED, STATUSES, statusLabel, statusStyle } from "@/lib/status";
import { daysSince, FOLLOW_UP_DAYS } from "@/lib/followup";
import type { Application } from "@/components/board";

const ROUTE: Record<string, string> = { egypt: "Egypt", europe: "Europe", canada: "Canada", australia: "Australia", other: "Abroad" };
const SIGNAL: Record<string, { label: string; tag: string; tagLabel: string }> = {
  assessment: { label: "Assessment received", tag: "assessment", tagLabel: "Assessment" },
  "interview-invite": { label: "Interview / call invite received", tag: "interview", tagLabel: "Interview" },
};

function followUpDraft(job: Application) {
  const when = job.date ? ` on ${job.date}` : "";
  const visa = job.visa ? " I am based in Cairo, Egypt, would need visa sponsorship, and am open to relocating." : "";
  return {
    subject: `Following up: ${job.role}`,
    body: `Hi ${job.company} team,\n\nI applied for the ${job.role} position${when} and wanted to follow up and reiterate my interest. I'm a full-stack developer with 4+ years of experience in Next.js, TypeScript, Node.js and PostgreSQL, and I'd be glad to share more about how I could contribute.${visa}\n\nIs there anything else I can provide?\n\nThank you for your time,\nAdham El-Gazoly\nelgazoly11@gmail.com`,
  };
}

export function JobDialog({ job, onClose, onPatch }: { job: Application | null; onClose: () => void; onPatch: (id: string, patch: Partial<Application>) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [date, setDate] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function call(body: Record<string, unknown>, key: string, patch: Partial<Application>, ok: string) {
    if (!job) return;
    setMsg(""); setBusy(key);
    try {
      const r = await fetch("/api/status", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: String(job.id), ...body, code }) });
      const j = await r.json();
      if (!j.ok) { setMsg(j.error || "Could not save"); return; }
      onPatch(String(job.id), patch); setMsg(ok);
    } catch { setMsg("Network error."); } finally { setBusy(null); }
  }

  const days = job ? daysSince(job.date) : null;
  const due = job && job.status === "applied" && days !== null && days >= FOLLOW_UP_DAYS;
  const draft = job ? followUpDraft(job) : null;
  const sig = job?.signal ? SIGNAL[job.signal] : undefined;
  const route = job ? (job.route && ROUTE[job.route] ? job.route : job.region === "egypt" ? "egypt" : "other") : "other";

  return (
    <Dialog open={job !== null} onOpenChange={(o) => { if (!o) { onClose(); setMsg(""); setConfirmId(null); } }}>
      <DialogContent className="border-white/10 bg-[#101018] text-white sm:max-w-2xl">
        {job && draft && (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl">{job.company}</DialogTitle>
              <DialogDescription className="text-sm text-white/70">{job.role}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={statusStyle(job.status)}>{statusLabel(job.status)}</Badge>
              {job.visa ? <Badge variant="outline" className="gap-1 border-fuchsia-400/40 text-fuchsia-300"><Plane className="size-3" /> {job.visa}</Badge> : null}
              <Badge variant="outline" className="gap-1 border-white/20 text-white/70">{route === "egypt" ? <MapPin className="size-3" /> : <Globe2 className="size-3" />} {ROUTE[route]}</Badge>
              {job.ask ? <Badge variant="outline" className="border-white/20 text-white/70">Ask: {job.ask}</Badge> : null}
              {job.date ? <span className="text-xs text-white/45">Applied {job.date}{days !== null ? ` (${days}d ago)` : ""}</span> : <span className="text-xs text-white/35">Applied date unknown</span>}
            </div>

            {sig && (
              <section aria-label="Email suggestion" className="grid gap-2 rounded-xl border border-orange-400/30 bg-orange-400/5 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-orange-200"><Mail className="size-4" /> {sig.label}{job.signalNote ? <span className="font-normal text-orange-200/70"> · {job.signalNote}</span> : null}</p>
                <p className="text-xs text-white/55">Found in your Gmail. Confirm to tag the job, or dismiss if it&apos;s not what it looks like.</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={!code || !!busy} onClick={() => call({ status: sig.tag }, "sig-tag", { status: sig.tag, signal: "", signalNote: "" }, `Tagged: ${sig.tagLabel}`)}>Tag as {sig.tagLabel}</Button>
                  <Button size="sm" variant="ghost" className="text-white/60" disabled={!code || !!busy} onClick={() => call({ clearSignal: true }, "sig-clear", { signal: "", signalNote: "" }, "Dismissed")}>Dismiss</Button>
                </div>
                {!code && <p className="text-xs text-white/40">Enter your access code below to confirm.</p>}
              </section>
            )}

            <div className="flex flex-wrap gap-4 text-sm">
              {job.website ? <a href={job.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ambient hover:text-ambient/80"><Globe2 className="size-4" /> {job.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a> : <span className="text-white/35">No company website saved</span>}
              {job.link ? <a href={job.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ambient hover:text-ambient/80"><ExternalLink className="size-4" /> Job posting</a> : null}
              <Link href={`/outreach?application=${job.id}`} prefetch={false} className="inline-flex items-center gap-1.5 text-ambient hover:text-ambient/80"><Mail className="size-4" /> Emails about this job</Link>
            </div>

            <section aria-label="Job description">
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-white/45">Job description</h3>
              <div className="max-h-[32dvh] overflow-auto whitespace-pre-wrap glass rounded-xl p-4 text-sm leading-relaxed text-white/80">{job.description || "No job description saved for this job."}</div>
            </section>
            {job.notes ? <p className="text-xs text-white/50"><span className="text-white/35">Notes: </span>{job.notes}</p> : null}

            {job.status === "applied" && (
              <section aria-label="Follow up" className={`grid gap-2 rounded-xl border p-4 ${due ? "border-amber-400/35 bg-amber-400/5" : "border-white/10 bg-black/20"}`}>
                <h3 className={`flex items-center gap-2 text-xs font-medium uppercase tracking-wider ${due ? "text-amber-300" : "text-white/45"}`}><CalendarClock className="size-4" /> {due ? `No reply in ${days} days: time to follow up` : "Follow-up draft"}</h3>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-white/75">{`Subject: ${draft.subject}\n\n${draft.body}`}</pre>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`); setMsg("Draft copied"); } catch { window.prompt("Copy the draft:", draft.body); } }}><ClipboardCopy className="size-4" /> Copy draft</Button>
                  <Button size="sm" variant="outline" onClick={() => { window.location.href = `mailto:?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`; }}><Mail className="size-4" /> Open in mail app</Button>
                </div>
                <p className="text-xs text-white/40">Nothing is sent from here. You add the recipient and send it yourself.</p>
              </section>
            )}

            <section aria-label="Edit job" className="grid gap-4 glass rounded-xl p-4">
              <h3 className="text-xs font-medium uppercase tracking-wider text-white/45">Tag this job</h3>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <Button key={s.value} type="button" size="sm" variant="outline" disabled={!!busy || !code}
                    className={job.status === s.value ? s.pick : "border-white/15 text-white/70"} onClick={() => call({ status: s.value }, s.value, { status: s.value, ...(job.signal ? { signal: "", signalNote: "" } : {}) }, `Marked: ${s.label}`)} aria-pressed={job.status === s.value}>
                    {busy === s.value ? <Loader2 className="size-4 animate-spin" /> : null} {s.label}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="applied-date" className="text-sm text-white/60">Applied on</label>
                <Input id="applied-date" type="date" value={date || job.date || ""} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="h-10 w-44 border-white/10 bg-black/30" />
                <Button size="sm" variant="outline" disabled={!code || !!busy || !(date && date !== job.date)} onClick={() => call({ date }, "date", { date }, "Date saved")}>Save date</Button>
              </div>
              <Input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Access code (needed to change anything)" aria-label="Access code" className="h-10 max-w-xs border-white/10 bg-black/30" />
              {msg && <p role="status" className="text-xs text-white/60">{msg}</p>}
              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                {confirmId === String(job.id) ? (
                  <>
                    <span className="text-sm text-rose-200">Delete this job from the board?</span>
                    <Button size="sm" variant="destructive" disabled={!code || !!busy} onClick={() => call({ status: DELETED }, DELETED, { status: DELETED }, "")}>
                      {busy === DELETED ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Yes, delete
                    </Button>
                    <Button size="sm" variant="ghost" className="text-white/60" disabled={!!busy} onClick={() => setConfirmId(null)}>Cancel</Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" className="-ml-2 text-rose-300" disabled={!code || !!busy} onClick={() => setConfirmId(String(job.id))}>
                    <Trash2 className="size-4" /> Delete job
                  </Button>
                )}
              </div>
            </section>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
