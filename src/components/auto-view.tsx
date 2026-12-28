"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AutoPanel } from "@/components/auto-panel";
import type { AutoRun, AutoSettings } from "@/lib/db";
import { useLive } from "@/lib/useLive";

type Auto = { settings: AutoSettings | null; runs: AutoRun[] };

export function AutoView({ auto: initial }: { auto: Auto }) {
  const [auto, setAuto] = useState(initial);
  // router.refresh() after saving options delivers new props: adopt them
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) { setSeen(initial); setAuto(initial); }
  const { ok } = useLive<{ auto: Auto }>("auto", (d) => setAuto(d.auto));
  const s = auto.settings;

  return (
    <main className="min-h-screen bg-[#07070b] text-white">
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-[#07070b]" />
      <div className="mx-auto max-w-3xl pb-[calc(6rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[calc(2rem+env(safe-area-inset-top))]">
        <Link href="/" className="inline-flex h-10 items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="size-4" /> Back to the board</Link>
        {!ok && <p role="status" className="text-xs text-amber-300">Reconnecting…</p>}
        {s ? <AutoPanel key={`${s.enabled}-${s.dailyCap}-${s.hourStart}-${s.hourEnd}`} settings={s} runs={auto.runs} />
          : <p className="mt-16 text-center text-sm text-white/70">Auto-apply isn’t set up yet. Its status shows here after the agent’s first run.</p>}
      </div>
    </main>
  );
}
