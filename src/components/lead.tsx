import type { ReactNode } from "react";

/** A section's headline: the one number that matters, on the dusk sky. Edge to edge on phones. */
export function Lead({ value, label, children }: { value: ReactNode; label: string; children?: ReactNode }) {
  return (
    <div className="sky -mx-4 px-4 py-6 sm:mx-0 sm:rounded-2xl sm:px-6">
      <p className="text-hero font-semibold tabular-nums">{value}</p>
      <p className="text-xl">{label}</p>
      {children ? <div className="mt-2 text-sm text-white/70">{children}</div> : null}
    </div>
  );
}
