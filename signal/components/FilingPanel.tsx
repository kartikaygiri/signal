"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { askFiling, gemini, readFiling, type Answer, type Reading } from "@/lib/insight";
import { KINDS } from "@/lib/kinds";
import { clock } from "@/lib/say";
import { tvSymbol } from "@/lib/widgets";
import type { Digest, Filing } from "@/lib/types";
import { says, Tag } from "./Bits";
import { useDesk } from "./Shell";
import Widget, { Credit } from "./Widget";

type Doc = Digest & { text?: string[] };
const docs = new Map<string, Promise<Doc>>();
/** One read per document, shared by every panel that asks for it. */
function getDoc(id: string): Promise<Doc> {
  const had = docs.get(id); if (had) return had;
  const p = fetch(`/api/document/${encodeURIComponent(id)}?text=1`).then(async (r) => { const b = await r.json().catch(() => null); if (!r.ok || !b) throw new Error(b?.error ?? "This document couldn't be read"); return b as Doc; });
  docs.set(id, p); p.catch(() => docs.delete(id));
  return p;
}
const readings = new Map<string, Reading>();

async function ours<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init), b = await r.json().catch(() => null);
  if (!r.ok || !b) throw new Error(b?.error ?? "The AI couldn't be reached. Try again in a minute.");
  return b as T;
}

const Quote = ({ text, page }: { text: string; page: number }) => <p className="quote"><q>{text.charAt(0).toUpperCase() + text.slice(1)}</q> <span>Page {page}</span></p>;

function Ai({ f, pages }: { f: Filing; pages: string[] }) {
  const { aiKey, model, openAi, shared, ready } = useDesk();
  const own = !!aiKey, auto = ready && shared && !own, id = `${own ? model : "signal"}|${f.id}`;
  const [read, setRead] = useState<Reading | undefined>(readings.get(id)), [answer, setAnswer] = useState<Answer | null>(null);
  const [ask, setAsk] = useState(""), [busy, setBusy] = useState(""), [bad, setBad] = useState("");
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const start = useRef<(what: "read" | "ask") => void>(() => {});
  const run = async (what: "read" | "ask") => {
    if (!own && !shared) return openAi();
    if (what === "ask" && !ask.trim()) return;
    stop.current?.abort(); const c = (stop.current = new AbortController());
    setBusy(what); setBad("");
    try {
      if (what === "read") { const r = own ? await readFiling(gemini(aiKey, model), f.company, pages, c.signal) : await ours<Reading>(`/api/explain/${encodeURIComponent(f.id)}`, { signal: c.signal }); readings.set(id, r); setRead(r); }
      else { setAnswer(null); setAnswer(own ? await askFiling(gemini(aiKey, model), ask, f.company, pages, c.signal) : await ours<Answer>("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: f.id, question: ask }), signal: c.signal })); }
    } catch (e) { if ((e as Error).name !== "AbortError") setBad((e as Error).message); }
    if (!c.signal.aborted) setBusy("");
  };
  useEffect(() => { start.current = run; });
  // Signal's own AI starts by itself, after a pause, so moving quickly down the list asks for nothing.
  useEffect(() => { if (!auto || readings.has(id)) return; const t = setTimeout(() => start.current("read"), 700); return () => clearTimeout(t); }, [auto, id]);
  return (
    <section className="ai">
      <h3>Explained by AI</h3>
      {!read && <><p className="quiet">Gemini reads the whole filing and explains it in plain words. Signal shows a point only if its quote is in the document.</p>
        {auto && !bad ? <p className="reading" role="status">Gemini is reading this filing. It takes a few seconds the first time.</p> : <Button variant="primary" label={bad && shared ? "Try again" : own || shared ? "Explain this filing" : "Set up AI"} isLoading={busy === "read"} onClick={() => run("read")} />}</>}
      {read && (read.points.length ? <>
        {read.headline && <p className="headline">{read.headline}</p>}
        <ul className="points">{read.points.map((p) => <li key={p.quote}><p>{p.says}</p><Quote text={p.quote} page={p.page} /></li>)}</ul>
        {read.unsaid && <p><b>Not in the filing:</b> {read.unsaid}</p>}
        {read.dropped > 0 && <p className="quiet">{read.dropped} more point{read.dropped > 1 ? "s were" : " was"} left out because {read.dropped > 1 ? "they" : "it"} couldn&apos;t be matched to the document.</p>}
        <p className="quiet">AI can still misread a line, so check the quote under each point.</p>
      </> : <p>Nothing Gemini said could be matched to the document, so nothing is shown.</p>)}
      <form className="question" onSubmit={(e) => { e.preventDefault(); run("ask"); }}>
        <TextInput label="Ask about this filing" isLabelHidden placeholder="Ask about this filing" value={ask} onChange={setAsk} width="100%" />
        <Button type="submit" variant="secondary" label="Ask" isLoading={busy === "ask"} />
      </form>
      <div role="status">{answer && <div className="answer"><p>{answer.answer}</p>{answer.quote && <Quote text={answer.quote} page={answer.page!} />}</div>}{bad && <p className="bad">{bad}</p>}</div>
    </section>
  );
}

export default function FilingPanel({ f, hasChart = true }: { f: Filing; hasChart?: boolean }) {
  const { followed, follow } = useDesk();
  const [doc, setDoc] = useState<Doc | null>(null), [bad, setBad] = useState("");
  useEffect(() => { if (!f.link) return; let live = true; getDoc(f.id).then((d) => live && setDoc(d), (e) => live && setBad(e.message)); return () => { live = false; }; }, [f.id, f.link]);
  const mine = followed.includes(f.code);
  return (
    <article className="filing">
      <p className="over"><Tag kind={f.kind} /> <span>{clock(f.at)}</span>{f.sector && <span>{f.sector}</span>}</p>
      <h2><Link href={`/company/${f.code}`} prefetch={false}>{f.company}</Link></h2>
      <p className="big">{says(f)}</p>
      <p className="quiet">{KINDS[f.kind].means}{f.opened && " The company's description gave no details, so Signal took this from the PDF itself."}</p>
      <div className="acts">
        {f.link && <Button variant="secondary" label="Open the PDF" href={`/filing/${f.id}`} target="_blank" />}
        <Button variant="secondary" label={mine ? "Following" : "Follow"} aria-pressed={mine} onClick={() => follow(f.code)} />
      </div>
      {f.link && <section className="doc" aria-busy={!doc && !bad}>
        <h3>In the document</h3>
        {!doc && !bad && <p className="quiet">Opening the PDF from BSE.</p>}
        {bad && <p className="quiet">{bad}. You can still open the PDF yourself.</p>}
        {doc?.scanned && <p className="quiet">This PDF is a scan, so there&apos;s no text to read. Open it to see what it says.</p>}
        {doc && !doc.scanned && <>
          {doc.subject && !f.opened && <p className="subject">{doc.subject}</p>}
          {doc.lines.length > 0 ? <ul className="lines">{doc.lines.map((l) => <li key={l.text}><Quote text={l.text} page={l.page} /></li>)}</ul> : <p className="quiet">No line in it carries a figure or a decision that Signal could pick out.</p>}
          <p className="quiet">{doc.pages} page{doc.pages === 1 ? "" : "s"}. These lines are the company&apos;s own words, picked by fixed rules.</p>
        </>}
      </section>}
      {doc?.text && !doc.scanned && <Ai key={f.id} f={f} pages={doc.text} />}
      {hasChart && f.ticker && <section><h3>Share price</h3><Widget kind="advanced-chart" title={`${f.company} share price`} height={320} config={{ symbol: tvSymbol(f.ticker), interval: "D", range: "6M", timezone: "Asia/Kolkata", style: "3", hide_top_toolbar: true, hide_legend: false, allow_symbol_change: false, save_image: false, autosize: true }} /><Credit>End-of-day prices from BSE.</Credit></section>}
    </article>
  );
}
