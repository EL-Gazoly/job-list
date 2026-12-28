"use client";
import { useEffect, useState } from "react";
import { ClipboardCopy, Download, ExternalLink, Loader2, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Lead } from "@/components/lead";
import { Unlock } from "@/components/unlock";
import { clearCode, useCode } from "@/lib/useCode";

type Pack = { id: string; company: string; role: string; link: string; route: string; visa: string; website: string; reason: string; applyVia: string; coverLetter: string; answers: string; hasCv: boolean };

export function HumanTab() {
  const code = useCode();
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!code) return;
    let on = true;
    const run = () => fetch("/api/packs", { headers: { "x-access-code": code }, cache: "no-store" })
      .then((r) => (r.status === 401 ? Promise.reject(new Error("locked")) : r.json()))
      .then((j) => { if (on) { setErr(""); setPacks(j.packs ?? []); } })
      .catch((e: Error) => { if (on) { if (e.message === "locked") { setErr("Wrong access code."); clearCode(); } else setErr("Could not load. Try again."); } });
    run();
    const t = setInterval(run, 15000);
    return () => { on = false; clearInterval(t); };
  }, [code]);

  const copy = async (text: string, what: string) => { try { await navigator.clipboard.writeText(text); setNote(`${what} copied`); } catch { window.prompt(`Copy ${what}:`, text); } setTimeout(() => setNote(""), 2000); };
  async function pdf(p: Pack) {
    setBusy(p.id + "pdf");
    try {
      const r = await fetch(`/api/packs/pdf?id=${p.id}`, { headers: { "x-access-code": code } });
      if (!r.ok) { setNote("No PDF for this pack"); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = `Adham-ElGazoly-CV-${p.company.replace(/[^A-Za-z0-9]+/g, "-")}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } finally { setBusy(null); }
  }
  async function act(p: Pack, action: "applied" | "dismiss") {
    setBusy(p.id + action);
    const r = await fetch("/api/packs", { method: "POST", headers: { "content-type": "application/json", "x-access-code": code }, body: JSON.stringify({ id: p.id, action }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    setBusy(null); if (r.ok) setPacks((cur) => (cur ?? []).filter((x) => x.id !== p.id)); else setNote(r.error || "Could not save");
  }

  if (!code) return <Unlock what="The Human-only inbox" error={err} />;
  if (!packs) return <p className="mt-10 text-center text-white/45"><Loader2 className="mx-auto size-5 animate-spin" /></p>;
  return (
    <section aria-label="Human-only inbox" className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 [overflow-wrap:anywhere]">
      <Lead value={packs.length} label={packs.length === 1 ? "job waiting for you" : "jobs waiting for you"}>Jobs the agent prepared but will not send for you (they restrict AI, need a custom form, or ask for something only you can answer). Everything is ready: download the CV, copy the text, open the page and apply.</Lead>
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      {packs.length === 0 && <p className="py-16 text-center text-white/45">Nothing waiting. The agent will drop prepared jobs here.</p>}
      {packs.map((p) => (
        <Card key={p.id} className="gap-4 rounded-2xl glass p-6">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-xl font-semibold">{p.company}</h3><p className="text-sm text-white/65">{p.role}</p></div>{p.visa ? <Badge variant="outline" className="border-fuchsia-400/40 text-fuchsia-300">{p.visa}</Badge> : null}</div>
          {p.reason && <p className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-4 text-sm text-amber-100/90"><b className="text-amber-300">Why it&apos;s yours: </b>{p.reason}</p>}
          {p.applyVia && <p className="text-sm text-white/60"><span className="text-white/40">Apply via: </span>{p.applyVia}</p>}
          <div className="flex flex-wrap gap-2">
            {p.link && <Button variant="default" onClick={() => window.open(p.link, "_blank", "noopener")}><ExternalLink className="size-4" /> Open application page</Button>}
            {p.hasCv && <Button variant="outline" onClick={() => pdf(p)} disabled={busy === p.id + "pdf"}>{busy === p.id + "pdf" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Download CV (PDF)</Button>}
            {p.coverLetter && <Button variant="outline" onClick={() => copy(p.coverLetter, "Cover letter")}><ClipboardCopy className="size-4" /> Copy cover letter</Button>}
            {p.answers && <Button variant="outline" onClick={() => copy(p.answers, "Answers")}><ClipboardCopy className="size-4" /> Copy answers</Button>}
          </div>
          {(p.coverLetter || p.answers) && <details className="text-sm text-white/70"><summary className="cursor-pointer text-ambient">Read cover letter and answers</summary>
            {p.coverLetter && <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap glass rounded-xl p-4 font-sans text-xs leading-relaxed">{p.coverLetter}</pre>}
            {p.answers && <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap glass rounded-xl p-4 font-sans text-xs leading-relaxed">{p.answers}</pre>}</details>}
          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            <Button variant="outline" className="border-emerald-400/40 text-emerald-300" onClick={() => act(p, "applied")} disabled={!!busy}><Check className="size-4" /> I applied</Button>
            <Button variant="ghost" className="text-white/50" onClick={() => act(p, "dismiss")} disabled={!!busy}><X className="size-4" /> Dismiss</Button>
          </div>
        </Card>
      ))}
    </section>
  );
}
