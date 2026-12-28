"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Polls /api/live: 60s while the tab is visible, paused while hidden. An unchanged poll costs
 * one database read. `scope` picks which half of the data the page needs.
 */
export function useLive<T>(scope: "items" | "auto", onData: (data: T) => void) {
  const [ok, setOk] = useState(true);
  const [updated, setUpdated] = useState(() => Date.now());
  const ver = useRef("");
  const handler = useRef(onData);
  useEffect(() => { handler.current = onData; });

  useEffect(() => {
    let alive = true; let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") {
        try {
          const r = await fetch(`/api/live?scope=${scope}&v=${ver.current}`, { cache: "no-store" });
          if (!r.ok) throw new Error(String(r.status));
          const j = await r.json();
          if (!alive) return;
          if (!j.unchanged) handler.current(j as T);
          ver.current = j.v; setOk(true); setUpdated(Date.now());
        } catch { if (alive) setOk(false); }
      }
      clearTimeout(timer);
      if (alive) timer = setTimeout(tick, 60000);
    };
    const onVis = () => { if (document.visibilityState === "visible") { ver.current = ""; tick(); } };
    document.addEventListener("visibilitychange", onVis);
    timer = setTimeout(tick, 3000);
    return () => { alive = false; clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); };
  }, [scope]);

  return { ok, updated };
}
