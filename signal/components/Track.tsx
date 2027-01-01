"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { inCrore, sayCrore } from "@/lib/money";
import { clock, shortDay } from "@/lib/say";
import { TRACKS } from "@/lib/tracks";
import type { Dated } from "@/lib/types";
import { Live, says } from "./Bits";
import { useLive } from "./useLive";

const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;

export default function Track({ slug, filings: before, days: kept }: { slug: string; filings: Dated[]; days: string[] }) {
  const t = TRACKS[slug], { snap, missed, late, checking } = useLive(null);
  // Today's part is replaced by the live feed. Earlier days stay as they were saved.
  const filings = useMemo(() => (snap ? [...snap.filings.filter((f) => f.kind === t.kind).map((f) => ({ ...f, day: snap.day })), ...before.filter((f) => f.day !== snap.day)] : before), [snap, before, t.kind]);
  const days = snap && !kept.includes(snap.day) ? [snap.day, ...kept] : kept;
  const [words, setWords] = useState(""), [sector, setSector] = useState("all"), [by, setBy] = useState<"new" | "big">("new");
  const sectors = useMemo(() => [...new Set(filings.map((f) => f.sector).filter((s): s is string => !!s))].sort(), [filings]);
  const find = words.trim().toLowerCase();
  const list = useMemo(() => {
    const l = filings.filter((f) => (sector === "all" || f.sector === sector) && (!find || `${f.company} ${f.text} ${f.ticker ?? ""}`.toLowerCase().includes(find)));
    return by === "big" ? [...l].sort((a, b) => inCrore(b.amount) - inCrore(a.amount)) : l;
  }, [filings, sector, find, by]);
  const sum = list.reduce((n, f) => n + inCrore(f.amount), 0), hasMoney = filings.some((f) => f.amount);
  const save = () => {
    const csv = ["Date,Time,BSE code,Company,Sector,What it says,Amount in crore,PDF", ...list.map((f) => [f.day, clock(f.at), f.code, f.company, f.sector ?? "", f.text, inCrore(f.amount) ? String(inCrore(f.amount)) : "", f.link ? `${location.origin}/filing/${f.id}` : ""].map(cell).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = `signal-${slug}-${days[0] ?? "today"}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  return (
    <div className="page">
      <nav className="tracks" aria-label="Trackers">{Object.entries(TRACKS).map(([s, x]) => <Link key={s} href={`/track/${s}`} aria-current={s === slug ? "page" : undefined}>{x.title}</Link>)}</nav>
      <h1>{t.title}</h1>
      <p className="sub">{list.length} filing{list.length === 1 ? "" : "s"} {days.length > 1 ? `from ${shortDay(days.at(-1)!)} to ${shortDay(days[0])}` : days.length ? `on ${shortDay(days[0])}` : ""}.{t.money && sum > 0 && ` ${t.money} ${sayCrore(sum)}.`}</p>
      {snap && <p className="line"><Live at={snap.readAt} day={snap.day} missed={missed} late={late} checking={checking} /></p>}
      <div className="tools">
        <TextInput type="search" label="Filter" isLabelHidden placeholder="Filter by company or word" value={words} onChange={setWords} hasClear startIcon="search" width={280} />
        <Selector label="Sector" isLabelHidden value={sector} onChange={(v) => setSector(v ?? "all")} options={[{ value: "all", label: "All sectors" }, ...sectors.map((s) => ({ value: s, label: s }))]} width={220} />
        {hasMoney && <Button variant="secondary" label={by === "big" ? "Show newest first" : "Show largest first"} onClick={() => setBy(by === "big" ? "new" : "big")} />}
        <Button variant="secondary" label="Save as CSV" onClick={save} isDisabled={!list.length} />
      </div>
      {list.length ? (
        <table className="sheet"><thead><tr><th scope="col">When</th><th scope="col">Company</th><th scope="col">What it says</th>{hasMoney && <th scope="col" className="num">Amount</th>}<th scope="col"><span className="sr">PDF</span></th></tr></thead>
          <tbody>{list.slice(0, 400).map((f) => <tr key={f.day + f.id}><td className="when">{shortDay(f.day)} <span>{clock(f.at)}</span></td><td className="co"><Link href={`/company/${f.code}`} prefetch={false}>{f.company}</Link>{f.sector && <span>{f.sector}</span>}</td><td className="txt">{says(f)}</td>{hasMoney && <td className="num">{f.amount ?? ""}</td>}<td className="pdf">{f.link && <a href={`/filing/${f.id}`} target="_blank" rel="noopener">PDF<span className="sr"> from {f.company}</span></a>}</td></tr>)}</tbody></table>
      ) : <p className="none">{filings.length ? "Nothing matches that filter." : "Nothing in this group yet."}</p>}
    </div>
  );
}
