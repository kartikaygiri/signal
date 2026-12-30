"use client";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { clock, shortDay } from "@/lib/say";
import { tvSymbol } from "@/lib/widgets";
import type { Dated } from "@/lib/types";
import { says, Tag } from "./Bits";
import FilingPanel from "./FilingPanel";
import { useDesk } from "./Shell";
import Widget, { Credit } from "./Widget";

export default function Company({ name, code, ticker, sector, filings, days }: { name: string; code?: string; ticker?: string; sector?: string; filings: Dated[]; days: number }) {
  const { followed, follow } = useDesk();
  const [open, setOpen] = useState<string | null>(null);
  const mine = !!code && followed.includes(code), symbol = ticker && tvSymbol(ticker), key = (f: Dated) => f.day + f.id;
  return (
    <div className="page company">
      <header><div><h1>{name}</h1><p className="sub">{[sector, ticker && `BSE: ${ticker}`, code && `Code ${code}`].filter(Boolean).join(", ")}</p></div>
        {code && <Button variant="secondary" label={mine ? "Following" : "Follow"} aria-pressed={mine} onClick={() => follow(code)} />}</header>
      {symbol && <div className="strip"><Widget kind="symbol-info" title={`${name} price and key figures`} height={130} config={{ symbol }} /></div>}
      <div className={symbol ? "two" : ""}>
        <section className="panel"><h2>Filings</h2>
          {filings.length ? <ol className="past">{filings.map((f) => (
            <li key={key(f)}><button type="button" aria-expanded={open === key(f)} onClick={() => setOpen(open === key(f) ? null : key(f))}><time>{shortDay(f.day)}, {clock(f.at)}</time><Tag kind={f.kind} /><span>{says(f)}</span></button>
              {open === key(f) && <FilingPanel f={f} hasChart={false} />}</li>))}</ol> : <p className="none">Nothing in the {days} day{days === 1 ? "" : "s"} Signal has kept.</p>}
          <p className="quiet">Signal keeps filings worth a look from late December 2026 onwards. For older ones, see <a href="https://www.bseindia.com/corporates/ann.html" target="_blank" rel="noopener noreferrer">BSE&apos;s announcements page</a>.</p>
        </section>
        {symbol && <div className="stack">
          <section className="panel"><h2>Share price</h2><Widget kind="advanced-chart" title={`${name} share price`} height={440} config={{ symbol, interval: "D", range: "12M", timezone: "Asia/Kolkata", style: "1", hide_side_toolbar: true, allow_symbol_change: false, save_image: false, autosize: true }} /><Credit>End-of-day prices from BSE.</Credit></section>
          <section className="panel"><h2>Company figures</h2><Widget kind="financials" title={`${name} financial figures`} height={640} config={{ symbol, displayMode: "regular" }} /><Credit>Check important figures against the company&apos;s own results.</Credit></section>
          <section className="panel"><h2>What it does</h2><Widget kind="symbol-profile" title={`About ${name}`} height={300} config={{ symbol }} /><Credit /></section>
        </div>}
      </div>
      {!symbol && <p className="quiet">This company isn&apos;t in the open list Signal uses for tickers, so there&apos;s no chart.</p>}
    </div>
  );
}
