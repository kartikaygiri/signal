"use client";
import { useState } from "react";
import { isWorthALook } from "@/lib/kinds";
import { clock } from "@/lib/say";
import type { Filing } from "@/lib/types";

const START = 8 * 60, STEP = 15;

/** The day's company filings by time: the ones worth a look stand above the line, the rest hang below it. */
export default function Noise({ filings, until }: { filings: Filing[]; until: number }) {
  const [on, setOn] = useState<number | null>(null);
  const end = Math.max(18 * 60, Math.ceil((until + 1) / STEP) * STEP);
  const bins = Array.from({ length: (end - START) / STEP }, (_, i) => ({ from: START + i * STEP, look: 0, rest: 0 }));
  const put = (at: number, look: boolean) => {
    const b = bins[Math.min(bins.length - 1, Math.max(0, Math.floor((at - START) / STEP)))];
    if (look) b.look++; else b.rest++;
  };
  for (const f of filings) { const l = isWorthALook(f.kind); put(f.at, l); f.also?.forEach((a) => put(a.at, l)); }
  const up = Math.max(1, ...bins.map((b) => b.look)), down = Math.max(1, ...bins.map((b) => b.rest));
  const span = (b: { from: number }, i: number) => (i === 0 ? `Before ${clock(START + STEP)}` : `${clock(b.from)} to ${clock(b.from + STEP)}`);
  const total = up + down;
  const b = on === null ? null : bins[on];
  const hours: { from: number; look: number; rest: number }[] = [];
  bins.forEach((x, i) => { if (i % 4 === 0) hours.push({ from: x.from, look: 0, rest: 0 }); const h = hours[hours.length - 1]; h.look += x.look; h.rest += x.rest; });

  return (
    <figure className="noise">
      <figcaption>
        <span className="key"><i className="look" />Worth a look</span>
        <span className="key"><i className="rest" />Routine, or no details given</span>
        <output aria-live="off">{b ? `${span(b, on!)}: ${b.look} worth a look, ${b.rest} not` : ""}</output>
      </figcaption>
      <div className="bars" style={{ gridTemplateColumns: `repeat(${bins.length}, 1fr)` }} onPointerLeave={() => setOn(null)}>
        {bins.map((x, i) => (
          <button key={x.from} type="button" tabIndex={x.look + x.rest ? 0 : -1} className={on === i ? "bin on" : "bin"} aria-label={`${span(x, i)}: ${x.look} worth a look, ${x.rest} not`}
            onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}
            style={{ gridTemplateRows: `${(up / total) * 100}% ${(down / total) * 100}%` }}>
            <span className="look" style={{ height: `${(x.look / up) * 100}%` }} />
            <span className="rest" style={{ height: `${(x.rest / down) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className="hours" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${bins.length}, 1fr)` }}>
        {bins.map((x, i) => i % 8 === 0 && <span key={x.from} style={{ gridColumn: `${i + 1} / span ${Math.min(8, bins.length - i)}` }}>{clock(x.from)}</span>)}
      </div>
      <details>
        <summary>See the counts by hour</summary>
        <table>
          <thead><tr><th scope="col">From</th><th scope="col">Worth a look</th><th scope="col">Routine or no details</th></tr></thead>
          <tbody>{hours.map((h, i) => <tr key={h.from}><th scope="row">{i === 0 ? `Before ${clock(h.from + 60)}` : clock(h.from)}</th><td>{h.look}</td><td>{h.rest}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
