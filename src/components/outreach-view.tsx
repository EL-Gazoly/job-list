"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Lead } from "@/components/lead";
import { Unlock } from "@/components/unlock";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { OUTREACH_STATUSES, type OutreachEmail } from "@/lib/outreach";
import { clearCode, useCode } from "@/lib/useCode";

export function OutreachView({ application }: { application: string }) {
  const code = useCode();
  const [emails, setEmails] = useState<OutreachEmail[] | null>(null);
  const [err, setErr] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // loaded once per visit: no polling, reload to refresh
  useEffect(() => {
    if (!code) return;
    let on = true;
    fetch("/api/outreach", { headers: { "x-access-code": code }, cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) { if (on) { setErr("Wrong access code."); clearCode(); } return; }
        const j = await r.json();
        if (!j.ok) throw new Error(j.error);
        if (on) { setErr(""); setEmails(j.emails); }
      })
      .catch(() => { if (on) setErr("Could not load your emails. Reload to try again."); });
    return () => { on = false; };
  }, [code]);

  const shown = (emails ?? []).filter((e) =>
    (!application || e.application_id === application) && (!status || e.status === status) && (!from || e.sent_at >= from) && (!to || e.sent_at <= to));
  // the list is newest first, so companies come out ordered by their latest email
  const byCompany = new Map<string, OutreachEmail[]>();
  for (const e of shown) byCompany.set(e.company, [...(byCompany.get(e.company) ?? []), e]);
  const groups = [...byCompany];

  return (
    <main className="min-h-screen bg-[#07070b] text-white [overflow-wrap:anywhere]">
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-[#07070b]" />
      <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[calc(2rem+env(safe-area-inset-top))]">
        <Link href="/" className="inline-flex h-10 w-fit items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="size-4" /> Back to the board</Link>

        {!code ? <Unlock what="Your outreach log" error={err} />
          : !emails ? (err ? <p role="alert" className="py-16 text-center text-sm text-rose-300">{err}</p> : <Loader2 aria-label="Loading" className="mx-auto mt-16 size-6 animate-spin" />)
          : (<>
            <Lead value={shown.length} label={shown.length === 1 ? "email sent" : "emails sent"}>
              {shown.filter((e) => e.status === "replied").length} replied.
              {application ? <> Showing one application. <Link href="/outreach" className="text-ambient underline">Show all emails</Link></> : null}
            </Lead>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="grid min-w-0 gap-1 text-xs text-white/70">From<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="appearance-none" /></label>
              <label className="grid min-w-0 gap-1 text-xs text-white/70">To<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="appearance-none" /></label>
              <label className="col-span-2 grid min-w-0 gap-1 text-xs text-white/70 sm:col-span-1">Status
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="glass h-10 rounded-lg px-2 text-sm">
                  <option value="">Any status</option>
                  {OUTREACH_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
            </div>

            {groups.length === 0 && <p className="py-16 text-center text-sm text-white/70">{emails.length ? "No emails match these filters." : "No emails logged yet. Add one with POST /api/outreach."}</p>}

            {groups.map(([company, list]) => (
              <section key={company} aria-label={company} className="grid grid-cols-[minmax(0,1fr)] gap-2">
                <h2 className="mt-4 text-xl font-semibold">{company}</h2>
                {list.map((e) => {
                  const s = OUTREACH_STATUSES.find((o) => o.value === e.status);
                  return (
                    <Card key={e.id} className="gap-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium">{e.recipient_name || e.recipient_address}</p>
                          {e.recipient_name ? <p className="text-xs text-white/70">{e.recipient_address}</p> : null}
                        </div>
                        <Badge variant="outline" className={`shrink-0 ${s?.style ?? ""}`}>{s?.label ?? e.status}</Badge>
                      </div>
                      <p className="text-xs text-white/70">{[e.sent_at, e.channel === "linkedin" ? "LinkedIn" : "Email", e.role_title].filter(Boolean).join(" · ")}</p>
                      <p>{e.subject}</p>
                      <p className="text-xs text-white/70">CV: {e.cv_file || "none recorded"}</p>
                      {e.notes ? <p className="text-xs text-white/70">Notes: {e.notes}</p> : null}
                      {e.body ? <details><summary className="cursor-pointer text-ambient">Read the message</summary><p className="mt-2 whitespace-pre-wrap text-white/80">{e.body}</p></details> : null}
                      <div className="flex flex-wrap gap-4">
                        {/* a full load, so the board reads ?job= and opens it */}
                        {e.application_id ? <a href={`/?job=${e.application_id}`} className="text-ambient">Open application</a> : <span className="text-white/45">No linked application</span>}
                        {e.address_source_url ? <a href={e.address_source_url} target="_blank" rel="noopener noreferrer" className="text-ambient">Where the address came from</a> : null}
                      </div>
                    </Card>
                  );
                })}
              </section>
            ))}
          </>)}
      </div>
    </main>
  );
}
