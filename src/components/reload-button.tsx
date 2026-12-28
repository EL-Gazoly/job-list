"use client";
import { useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** An installed app has no browser reload button, so it gets its own. Hidden in a normal tab. */
export function ReloadButton() {
  const [busy, setBusy] = useState(false);
  async function reload() {
    setBusy(true);
    // pick up a newly deployed service worker too; offline, this fails and the reload shows the saved copy
    try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch { /* reload anyway */ }
    window.location.reload();
  }
  return (
    <Button
      variant="secondary" size="icon-lg" onClick={reload} disabled={busy} aria-label="Reload page"
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 hidden rounded-full border border-white/15 shadow-lg [@media(display-mode:standalone)]:inline-flex"
    >
      <RotateCw className={`size-4 ${busy ? "animate-spin" : ""}`} />
    </Button>
  );
}
