"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CommandPalette, CommandPaletteInput } from "@astryxdesign/core/CommandPalette";
import { TRACKS } from "@/lib/tracks";

type Item = { id: string; label: string; auxiliaryData: { group: string; code: string; find: string; size?: number } };
const PAGES: [string, string, string, string][] = [
  ["/", "Desk", "DESK", "today filings live home news"], ["/market", "Market map", "MKT", "heatmap sensex prices rupee dollar gold oil"], ["/dates", "Results calendar", "CAL", "board meetings dates economy events"],
  ...Object.entries(TRACKS).map(([slug, t]) => [`/track/${slug}`, t.title, t.code, t.find] as [string, string, string, string]),
  ["!night", "Switch between day and night", "MODE", "dark light theme"], ["!ai", "AI settings", "AI", "gemini key insight"],
];
const pages: Item[] = PAGES.map(([id, label, code, find]) => ({ id, label, auxiliaryData: { group: "Pages", code, find } }));

/** Best match first: an exact code or ticker, then a name that starts with the words, then any that contain them. */
function rank(items: Item[], words: string) {
  const q = words.trim().toLowerCase();
  const score = (i: Item) => {
    const code = i.auxiliaryData.code.toLowerCase(), name = i.label.toLowerCase();
    if (code === q) return 0; if (name.startsWith(q)) return 1; if (code.startsWith(q)) return 2; if (name.includes(` ${q}`)) return 3;
    return name.includes(q) || i.auxiliaryData.find.includes(q) ? 4 : 9;
  };
  return items.map((i) => [score(i), i] as const).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0] || (b[1].auxiliaryData.size ?? 0) - (a[1].auxiliaryData.size ?? 0) || a[1].label.length - b[1].label.length).map(([, i]) => i);
}

export default function Commands({ isOpen, onOpenChange, go }: { isOpen: boolean; onOpenChange: (v: boolean) => void; go: (to: string) => void }) {
  const [companies, setCompanies] = useState<Item[]>([]);
  const best = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpen || companies.length) return;
    let live = true;
    fetch("/api/companies").then((r) => r.json()).then((d: { companies: [string, string, number, number][]; sectors: string[] }) => {
      if (live) setCompanies(d.companies.map(([t, n, s, size]) => ({ id: `/company/${encodeURIComponent(t)}`, label: n, auxiliaryData: { group: "Companies", code: t, find: d.sectors[s].toLowerCase(), size } })));
    }).catch(() => {});
    return () => { live = false; };
  }, [isOpen, companies.length]);
  const source = useMemo(() => ({
    bootstrap: () => { best.current = null; return pages; },
    search: (q: string) => {
      const found = q.trim() ? [...rank(pages, q).slice(0, 5), ...rank(companies, q).slice(0, 12)] : pages;
      best.current = q.trim() ? found[0]?.id ?? null : null;
      return found;
    },
  }), [companies]);
  const pick = (v: string) => { onOpenChange(false); go(v); };
  // Enter takes the best match when nothing is highlighted, so "infy" and Enter is enough.
  const enter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing || e.currentTarget.getAttribute("aria-activedescendant") || !best.current) return;
    e.preventDefault(); pick(best.current);
  };
  return (
    <CommandPalette<Item> isOpen={isOpen} onOpenChange={onOpenChange} searchSource={source} label="Find a company or page" emptySearchText="No company or page matches that"
      input={<CommandPaletteInput placeholder="Company name, ticker or page" onKeyDown={enter} />}
      onValueChange={pick}
      renderItem={(i) => <span className="cmd"><span>{i.label}</span><code>{i.auxiliaryData.code}</code></span>} />
  );
}
