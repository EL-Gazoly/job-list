import type { ReactNode } from "react";
import { INTERVIEW, POSITIVE, REPLIED } from "@/components/pipeline";
import type { Application } from "@/components/board";

// Stops sit on the same parabola the SVG path draws: x in %, y in % of the route box.
const STOPS = [{ x: 10, y: 60 }, { x: 30, y: 30 }, { x: 50, y: 20 }, { x: 70, y: 30 }, { x: 90, y: 60 }];
const ARC = "M10 60 Q50 -20 90 60";

/** Full-bleed header: the one number that matters, then the path an application travels. */
export function Hero({ items, followUps, action, stats }: { items: Application[]; followUps: number; action: ReactNode; stats: { label: string; value: number }[] }) {
  const jobs = items.filter((a) => a.status !== "human-only");
  const count = (list: string[]) => jobs.filter((a) => list.includes(a.status)).length;
  const route = [
    { label: "Applied", v: jobs.length }, { label: "Replied", v: count(REPLIED) }, { label: "Positive", v: count(POSITIVE) },
    { label: "Interview", v: count(INTERVIEW) }, { label: "Offer", v: count(["offer"]) },
  ];
  const furthest = route.reduce((far, s, i) => (s.v > 0 ? i : far), 0);
  const open = items.filter((a) => a.status !== "rejected").length;

  return (
    <header className="relative isolate w-full overflow-hidden bg-[linear-gradient(180deg,#07070b_0,#141640_40%,#3b2a55_72%,#07070b_100%)]">
      {/* ambient light: the sun just under the horizon */}
      <div aria-hidden className="pointer-events-none absolute bottom-24 left-1/2 -z-10 h-64 w-[48rem] max-w-[140%] -translate-x-1/2 rounded-[50%] bg-[#ff9d5c]/30 blur-[96px]" />

      <div className="mx-auto max-w-6xl pb-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[calc(2rem+env(safe-area-inset-top))] sm:pl-[max(2rem,env(safe-area-inset-left))] sm:pr-[max(2rem,env(safe-area-inset-right))]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-sm font-medium text-white/80">Adham El-Gazoly’s job hunt</h1>
          {action}
        </div>

        <div className="mt-8">
          <p className="text-hero font-semibold tabular-nums">{open}</p>
          <p className="text-xl">applications still open</p>
          <p className="mt-2 text-sm text-white/70">{followUps ? <span className="text-[#ffc078]">{followUps} waiting for a follow-up.</span> : "No follow-ups due."} Updated automatically by my agent.</p>
        </div>

        <div role="img" aria-label={route.map((s) => `${s.label}: ${s.v}`).join(", ")} className="relative mt-8 h-40 sm:h-48">
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full fill-none">
            <path d={ARC} stroke="white" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
            <defs><clipPath id="travelled"><rect x="0" y="0" width={STOPS[furthest].x} height="100" /></clipPath></defs>
            <path d={ARC} stroke="#ffb454" strokeWidth="2" vectorEffect="non-scaling-stroke" clipPath="url(#travelled)" />
          </svg>
          {route.map((s, i) => (
            <div key={s.label} aria-hidden className="absolute flex w-1/5 -translate-x-1/2 flex-col items-center" style={{ left: `${STOPS[i].x}%`, top: `${STOPS[i].y}%` }}>
              <span className={`size-4 -translate-y-1/2 rounded-full border-2 ${s.v ? "border-[#ffb454] bg-[#ffb454] shadow-[0_0_16px_#ffb454]" : "border-white/50 bg-[#1b1a40]"}`} />
              <span className="text-xl font-semibold tabular-nums">{s.v}</span>
              <span className="text-xs text-white/70">{s.label}</span>
            </div>
          ))}
        </div>

        <dl className="mt-8 grid grid-cols-3 gap-2 lg:grid-cols-6">
          {stats.map((s) => (
            <div key={s.label} className="flex min-w-0 flex-col-reverse rounded-2xl border border-white/15 bg-white/[0.08] p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] backdrop-blur-xl">
              <dt className="truncate text-xs text-white/70">{s.label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
