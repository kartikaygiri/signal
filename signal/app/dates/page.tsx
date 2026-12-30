import type { Metadata } from "next";
import Link from "next/link";
import Widget, { Credit } from "@/components/Widget";
import { getHistory, together } from "@/lib/history";
import { indiaNow } from "@/lib/market";
import { shortDay } from "@/lib/say";
import { getSnapshot } from "@/lib/snapshot";
import type { Dated } from "@/lib/types";

export const revalidate = 300;
export const metadata: Metadata = { title: "Calendar | Signal", description: "When Indian companies' boards meet to approve results, and India's economic releases." };

export default async function Page() {
  const [snap, past] = await Promise.all([getSnapshot(), getHistory()]);
  const today = indiaNow().day, all = together(snap?.day ?? today, snap?.filings ?? [], past.filings), days = new Map<string, Dated[]>(), had = new Set<string>();
  // Newest announcement first, so a changed date replaces the old one.
  for (const f of all) if (f.meets && f.meets >= today && !had.has(`${f.code}|${f.kind}`)) { had.add(`${f.code}|${f.kind}`); days.set(f.meets, [...(days.get(f.meets) ?? []), f]); }
  const sorted = [...days].sort(([a], [b]) => a.localeCompare(b)), kept = new Set(all.map((f) => f.day)).size;
  return (
    <div className="page">
      <h1>Calendar</h1>
      <div className="two">
        <section className="panel"><h2>Board meetings</h2>
          <p className="quiet">Companies tell BSE before their board meets to approve results. This list is built from the {kept} day{kept === 1 ? "" : "s"} of filings Signal has kept, so it isn&apos;t every company yet.</p>
          {sorted.length ? <dl className="days">{sorted.map(([day, list]) => <div key={day}><dt>{shortDay(day)}</dt><dd><ul>{list.sort((a, b) => (b.size ?? 0) - (a.size ?? 0)).map((f) => <li key={f.id}><Link href={`/company/${f.code}`} prefetch={false}>{f.company}</Link><span>{f.text.replace(/^Board meets on \d+ \w+ \d+ ?/, "").replace(/^to /, "To ") || "Board meeting"}</span></li>)}</ul></dd></div>)}</dl> : <p className="none">No dates announced yet.</p>}
        </section>
        <section className="panel"><h2>India&apos;s economy</h2><Widget kind="events" title="Economic releases for India" height={620} config={{ countryFilter: "in", importanceFilter: "-1,0,1" }} /><Credit>Releases such as inflation, output and the budget gap.</Credit></section>
      </div>
    </div>
  );
}
