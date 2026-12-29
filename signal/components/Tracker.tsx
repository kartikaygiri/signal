"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isWorthALook, KINDS, ORDER } from "@/lib/kinds";
import { clock, count, longDay } from "@/lib/say";
import type { Kind, Snapshot } from "@/lib/types";
import Noise from "./Noise";
import Row from "./Row";

type View = "look" | Kind;
const EVERY = 5 * 60 * 1000;
const PAGE = 40;

function useFollowed() {
  const [codes, setCodes] = useState<string[]>([]);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("signal.follow") ?? "[]"); if (Array.isArray(v)) setCodes(v.filter((c) => typeof c === "string")); } catch {} }, []);
  const toggle = useCallback((code: string) => setCodes((was) => {
    const now = was.includes(code) ? was.filter((c) => c !== code) : [...was, code];
    try { localStorage.setItem("signal.follow", JSON.stringify(now)); } catch {}
    return now;
  }), []);
  return { codes, toggle };
}

export default function Tracker({ first }: { first: Snapshot | null }) {
  const [snap, setSnap] = useState(first);
  const [missed, setMissed] = useState(false);
  const [view, setView] = useState<View>("look");
  const [mine, setMine] = useState(false);
  const [words, setWords] = useState("");
  const [shown, setShown] = useState(PAGE);
  const seen = useRef(new Set(first?.filings.map((f) => f.id)));
  const { codes, toggle } = useFollowed();

  useEffect(() => {
    let last = Date.now();
    const check = async () => {
      last = Date.now();
      try {
        const r = await fetch("/api/filings");
        if (!r.ok) throw new Error();
        const next: Snapshot = await r.json();
        setMissed(false);
        setSnap((was) => {
          if (was && (next.day < was.day || (next.day === was.day && next.readAt < was.readAt))) return was;
          if (!was || next.day !== was.day) seen.current = new Set(next.filings.map((f) => f.id));
          return next;
        });
      } catch { setMissed(true); }
    };
    if (!first) check();
    const t = setInterval(() => { if (!document.hidden) check(); }, EVERY);
    const back = () => { if (!document.hidden && Date.now() - last > EVERY) check(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [first]);

  const tally = useMemo(() => {
    const by = {} as Record<Kind, number>;
    for (const f of snap?.filings ?? []) by[f.kind] = (by[f.kind] ?? 0) + 1;
    return by;
  }, [snap]);

  const find = words.trim().toLowerCase();
  const list = useMemo(() => (snap?.filings ?? []).filter((f) => {
    if (mine && !codes.includes(f.code)) return false;
    // A search or a followed company looks through everything, routine filings included.
    if (view === "look" ? !(find || mine) && !isWorthALook(f.kind) : f.kind !== view) return false;
    return !find || `${f.company} ${f.text} ${f.code}`.toLowerCase().includes(find);
  }), [snap, view, mine, codes, find]);

  const pick = (v: View) => { setView(v); setShown(PAGE); };

  if (!snap) return (
    <section className="empty"><h1>{missed ? "BSE's feed isn't answering." : "Reading today's filings."}</h1><p>{missed ? "Signal tries again every 5 minutes while this page is open." : "This takes a few seconds."}</p></section>
  );

  const worth = snap.filings.filter((f) => isWorthALook(f.kind)).length;
  const others = snap.total - snap.fromCompanies;
  const s = snap.sensex;

  return (
    <>
      <section className="lead">
        <p className="line">
          <span>{longDay(snap.day)}</span>
          <span>Read from BSE at {clock(snap.readAt)}</span>
          {s && <span>SENSEX {s.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}, {s.change < 0 ? "down" : "up"} {Math.abs(s.percent).toFixed(2)}%</span>}
        </p>
        <h1>{count(snap.total)} notices reached BSE today. {worth === 0 ? "None are" : worth === 1 ? "One is" : `${count(worth)} are`} worth a look.</h1>
        <p className="sub">Signal reads every notice, sets the paperwork aside and says in plain words what the rest is about.</p>
        <Noise filings={snap.filings} until={snap.readAt} />
        {others > 0 && <p className="note">Another {count(others)} notices came from mutual funds and bonds, mostly daily prices. They aren&apos;t drawn here.</p>}
      </section>

      <section className="list" aria-label="Filings">
        <div className="tools">
          <label className="find"><span className="sr">Find a company or word</span>
            <input type="search" placeholder="Find a company or word" value={words} onChange={(e) => { setWords(e.target.value); setShown(PAGE); }} /></label>
          <button type="button" className="mine" aria-pressed={mine} onClick={() => { setMine(!mine); setShown(PAGE); }}>Companies I follow{codes.length > 0 && ` (${codes.length})`}</button>
        </div>
        <div className="kinds" role="group" aria-label="Show one kind of filing">
          <button type="button" aria-pressed={view === "look"} onClick={() => pick("look")}>Worth a look <b>{worth}</b></button>
          {[...ORDER, "unsorted" as const, "routine" as const].filter((k) => tally[k]).map((k) => (
            <button key={k} type="button" className={k} aria-pressed={view === k} onClick={() => pick(k)}>{KINDS[k].name} <b>{tally[k]}</b></button>
          ))}
        </div>
        {view !== "look" && <p className="means">{KINDS[view].means}</p>}
        {missed && <p className="means" role="status">BSE&apos;s feed didn&apos;t answer the last time Signal checked. These filings were read at {clock(snap.readAt)}.</p>}
        {list.length === 0 ? (
          <p className="none">{mine && codes.length === 0 ? "You aren't following any companies yet. Press the star beside a company's name to follow it. Your list stays in this browser."
            : mine ? "Nothing from the companies you follow yet today."
            : find ? `Nothing filed today matches "${words.trim()}".`
            : "Nothing here yet today. BSE's feed starts again at midnight and most filings arrive during the working day."}</p>
        ) : (
          <ol className="rows">{list.slice(0, shown).map((f) => <Row key={f.id} f={f} fresh={!seen.current.has(f.id)} starred={codes.includes(f.code)} onStar={toggle} />)}</ol>
        )}
        {list.length > shown && <button type="button" className="more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more of {list.length - shown} left</button>}
      </section>
    </>
  );
}
