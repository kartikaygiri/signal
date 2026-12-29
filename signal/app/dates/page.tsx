import type { Metadata } from "next";
import Link from "next/link";
import { sayDate } from "@/lib/sort";
import { getSnapshot } from "@/lib/snapshot";
import type { Filing } from "@/lib/types";

export const revalidate = 300;
export const metadata: Metadata = { title: "Results dates announced today | Signal", description: "Board meeting dates that companies announced on BSE today, soonest first." };

export default async function Page() {
  const snap = await getSnapshot();
  const days = new Map<string, Filing[]>();
  for (const f of snap?.filings ?? []) if (f.meets && f.kind === "date") days.set(f.meets, [...(days.get(f.meets) ?? []), f]);
  const sorted = [...days].sort(([a], [b]) => a.localeCompare(b));
  return (
    <section className="plain">
      <h1>Results dates announced today</h1>
      <p className="sub">Companies must tell BSE before the board meets to approve results. These are the dates announced today, soonest first. Dates announced on earlier days aren&apos;t listed.</p>
      {sorted.length === 0 ? <p className="none">No dates announced yet today.</p> : (
        <dl className="days">{sorted.map(([day, list]) => (
          <div key={day}><dt>{sayDate(day)}</dt><dd><ul>{list.map((f) => (
            <li key={f.id}><Link href={`/company/${f.code}`} prefetch={false}>{f.company}</Link><span>{f.text.replace(/^Board meets on \d+ \w+ \d+ ?/, "").replace(/^to /, "To ") || "Board meeting"}</span></li>
          ))}</ul></dd></div>
        ))}</dl>
      )}
    </section>
  );
}
