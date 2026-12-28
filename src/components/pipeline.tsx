"use client";
import { motion } from "framer-motion";
import { Lead } from "@/components/lead";
import type { Application } from "@/components/board";

export const REPLIED = ["phone-call", "interview-prepared", "interview", "assessment", "offer", "rejected"];
export const POSITIVE = ["phone-call", "interview-prepared", "interview", "assessment", "offer"];
export const INTERVIEW = ["interview-prepared", "interview", "offer"];
const GROUPS: [string, (a: Application) => boolean][] = [
  ["Egypt", (a) => (a.route === "egypt" || (!a.route && a.region === "egypt"))],
  ["Europe", (a) => a.route === "europe"], ["Canada", (a) => a.route === "canada"], ["Australia", (a) => a.route === "australia"],
  ["Elsewhere abroad", (a) => !(a.route === "egypt" || a.route === "europe" || a.route === "canada" || a.route === "australia" || (!a.route && a.region === "egypt"))],
  ["With visa / relocation", (a) => Boolean(a.visa)], ["Without visa", (a) => !a.visa],
];
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "–");

export function Pipeline({ items }: { items: Application[] }) {
  const jobs = items.filter((a) => a.status !== "human-only");
  const n = jobs.length, replied = jobs.filter((a) => REPLIED.includes(a.status)).length, positive = jobs.filter((a) => POSITIVE.includes(a.status)).length;
  const interviews = jobs.filter((a) => INTERVIEW.includes(a.status)).length, offers = jobs.filter((a) => a.status === "offer").length;
  const steps = [
    { label: "Applied", v: n }, { label: "Got a reply", v: replied }, { label: "Positive (call, assessment, interview)", v: positive },
    { label: "Interview stage", v: interviews }, { label: "Offers", v: offers },
  ];
  return (
    <section aria-label="Pipeline" className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6">
      <Lead value={pct(replied, n)} label="reply rate">{replied} of {n} applications got an answer.</Lead>
      <div className="grid gap-4 glass rounded-2xl p-6">
        <h2 className="font-semibold">Funnel</h2>
        {steps.map((s, i) => (
          <div key={s.label}>
            <div className="mb-1 flex items-baseline justify-between text-sm"><span className="text-white/70">{s.label}</span><span className="tabular-nums"><b>{s.v}</b> <span className="text-white/45">· {pct(s.v, n)}</span></span></div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10"><motion.div className={`h-full rounded-full bg-gradient-to-r from-[#7c6cf0] to-ambient`} initial={{ width: 0 }} animate={{ width: n ? `${Math.max(2, (s.v / n) * 100)}%` : 0 }} transition={{ duration: 0.7, delay: i * 0.08 }} /></div>
          </div>
        ))}
        <p className="text-xs text-white/40">A reply is any tag you set or rejection the Gmail check found. Untagged jobs count as no reply yet.</p>
      </div>
      <div className="overflow-x-auto glass rounded-2xl">
        <table className="w-full text-sm">
          <caption className="p-6 pb-4 text-left font-semibold">Response rate by group</caption>
          <thead><tr className="text-left text-xs uppercase tracking-wider text-white/45"><th className="px-6 py-2 font-medium">Group</th><th className="px-4 py-2 font-medium">Applied</th><th className="px-4 py-2 font-medium">Replies</th><th className="hidden px-4 py-2 font-medium sm:table-cell">Positive</th><th className="hidden px-4 py-2 font-medium sm:table-cell">Rejected</th><th className="px-6 py-2 font-medium">Reply rate</th></tr></thead>
          <tbody>
            {GROUPS.map(([name, f]) => { const g = jobs.filter(f), r = g.filter((a) => REPLIED.includes(a.status)).length; return (
              <tr key={name} className="border-t border-white/10"><th scope="row" className="px-6 py-2 text-left font-normal">{name}</th><td className="px-4 py-2 tabular-nums">{g.length}</td><td className="px-4 py-2 tabular-nums">{r}</td><td className="hidden px-4 py-2 tabular-nums sm:table-cell">{g.filter((a) => POSITIVE.includes(a.status)).length}</td><td className="hidden px-4 py-2 tabular-nums sm:table-cell">{g.filter((a) => a.status === "rejected").length}</td><td className="px-6 py-2 tabular-nums">{pct(r, g.length)}</td></tr>); })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
