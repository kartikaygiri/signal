"use client";
import { useEffect, useState } from "react";
import { isLate } from "@/lib/market";
import type { Snapshot } from "@/lib/types";

const EVERY = 60_000, AGAIN = 5_000;
/** Today's filings, asked for again every minute while the page is in view. `missed` is true when the last try failed, `late` when BSE itself has written nothing for a while, and `checking` until the first answer, because the page itself may be an old copy. */
export function useLive(first: Snapshot | null) {
  const [snap, setSnap] = useState(first), [missed, setMissed] = useState(false), [late, setLate] = useState(false), [checking, setChecking] = useState(true);
  useEffect(() => {
    let last = 0, gone = false, tries = 0, soon: ReturnType<typeof setTimeout>;
    const check = async () => {
      last = Date.now();
      try {
        const r = await fetch("/api/filings"); if (!r.ok) throw new Error();
        const next: Snapshot = await r.json(); if (gone) return;
        tries = 0; setChecking(false); setMissed(false); setLate(isLate(next.day, next.readAt));
        // A slower copy can arrive after a newer one. Never go back in time.
        setSnap((was) => (was && (next.day < was.day || (next.day === was.day && next.readAt < was.readAt)) ? was : next));
      } catch {
        if (gone) return;
        // One bad answer is common and soon mended, so ask again before saying anything.
        if (++tries < 3) soon = setTimeout(check, AGAIN); else { setChecking(false); setMissed(true); }
      }
    };
    check();
    const t = setInterval(() => { if (!document.hidden) check(); }, EVERY);
    const back = () => { if (!document.hidden && Date.now() - last > EVERY) check(); };
    document.addEventListener("visibilitychange", back);
    return () => { gone = true; clearInterval(t); clearTimeout(soon); document.removeEventListener("visibilitychange", back); };
  }, []);
  return { snap, missed, late, checking };
}
