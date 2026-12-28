export const STATUSES = [
  { value: "applied", label: "Applied", style: "border-emerald-400/40 text-emerald-300", pick: "bg-emerald-400/15 border-emerald-400/60 text-emerald-200" },
  { value: "phone-call", label: "Phone call", style: "border-sky-400/40 text-sky-300", pick: "bg-sky-400/15 border-sky-400/60 text-sky-200" },
  { value: "interview-prepared", label: "Interview prepared", style: "border-violet-400/40 text-violet-300", pick: "bg-violet-400/15 border-violet-400/60 text-violet-200" },
  { value: "assessment", label: "Assessment", style: "border-orange-400/40 text-orange-300", pick: "bg-orange-400/15 border-orange-400/60 text-orange-200" },
  { value: "interview", label: "Interview", style: "border-indigo-400/40 text-indigo-300", pick: "bg-indigo-400/15 border-indigo-400/60 text-indigo-200" },
  { value: "offer", label: "Offer", style: "border-amber-400/40 text-amber-300", pick: "bg-amber-400/15 border-amber-400/60 text-amber-200" },
  { value: "rejected", label: "Rejected", style: "border-rose-400/40 text-rose-300", pick: "bg-rose-400/15 border-rose-400/60 text-rose-200" },
] as const;
/** Soft delete: the row stays so the Mac sync cannot re-create it, and the board hides it. */
export const DELETED = "deleted";
export const STATUS_VALUES: string[] = [...STATUSES.map((s) => s.value), "human-only", DELETED];
export const statusStyle = (v: string) => STATUSES.find((s) => s.value === v)?.style ?? "border-white/20 text-white/70";
export const statusLabel = (v: string) => STATUSES.find((s) => s.value === v)?.label ?? v;
