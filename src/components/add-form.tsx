"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const empty = { company: "", role: "", website: "", description: "", where: "other", visa: false, nickname: "" };

export function AddForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(empty);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/applications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ company: f.company, role: f.role, website: f.website, description: f.description, nickname: f.nickname, region: f.where === "egypt" ? "egypt" : "abroad", route: f.where === "other" ? "worldwide" : f.where, visa: f.visa, code }) });
      const j = await r.json();
      if (!j.ok) { setErr(j.error || "Something went wrong"); return; }
      setDone(true); setF(empty); router.refresh();
      setTimeout(() => { setDone(false); setOpen(false); }, 1100);
    } catch { setErr("Network error. Try again."); } finally { setBusy(false); }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} className="h-10 rounded-xl"><Plus className="size-4" /> Add application</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto border-white/10 bg-[#101018] text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add an application</DialogTitle>
            <DialogDescription className="text-white/55">Saved to the database and shown on the board.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="grid gap-3.5">
            <div className="grid gap-1.5"><Label htmlFor="company">Company *</Label>
              <Input id="company" required maxLength={255} value={f.company} onChange={set("company")} className="h-11 border-white/10 bg-black/30" /></div>
            <div className="grid gap-1.5"><Label htmlFor="role">Role *</Label>
              <Input id="role" required maxLength={255} value={f.role} onChange={set("role")} className="h-11 border-white/10 bg-black/30" /></div>
            <div className="grid gap-1.5"><Label htmlFor="website">Company website</Label>
              <Input id="website" inputMode="url" placeholder="https://company.com" maxLength={500} value={f.website} onChange={set("website")} className="h-11 border-white/10 bg-black/30" /></div>
            <div className="grid gap-1.5"><Label htmlFor="description">Job description</Label>
              <Textarea id="description" maxLength={10000} rows={6} value={f.description} onChange={set("description")} className="border-white/10 bg-black/30" /></div>
            <div className="grid gap-1.5"><Label htmlFor="where">Where is the job?</Label>
              <select id="where" value={f.where} onChange={(e) => setF({ ...f, where: e.target.value })} className="h-11 rounded-lg border border-white/10 bg-black/30 px-3">
                <option value="egypt">Egypt</option><option value="europe">Europe</option><option value="canada">Canada</option><option value="australia">Australia</option><option value="other">Elsewhere / remote abroad</option>
              </select></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.visa} onChange={(e) => setF({ ...f, visa: e.target.checked })} className="size-4 accent-fuchsia-400" /> Offers visa or relocation support</label>
            {/* honeypot: hidden from people, bots fill it */}
            <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-0 opacity-0" name="nickname" value={f.nickname} onChange={set("nickname")} />
            <div className="grid gap-1.5"><Label htmlFor="code">Access code *</Label>
              <Input id="code" type="password" required autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className="h-11 border-white/10 bg-black/30" /></div>
            {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}
            <Button type="submit" disabled={busy || done} className="h-11">
              {done ? <><Check className="size-4" /> Saved</> : busy ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : "Save application"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
