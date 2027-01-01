"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Drawer } from "@astryxdesign/core/Drawer";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { useHotkeys } from "@astryxdesign/core/hooks";
import { briefDay, gemini, type Brief } from "@/lib/insight";
import { isWorthALook, KINDS, ORDER } from "@/lib/kinds";
import { inCrore, sayCrore } from "@/lib/money";
import { clock, count, longDay, shortDay } from "@/lib/say";
import type { Dated, Filing, Kind, Snapshot } from "@/lib/types";
import { Live, says, Sensex, Tag } from "./Bits";
import FilingPanel from "./FilingPanel";
import Noise from "./Noise";
import { useDesk } from "./Shell";
import { useLive } from "./useLive";

type View = "look" | Kind;
const PAGE = 60;

function useWide() {
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => { const m = matchMedia("(min-width: 1080px)"), f = () => setWide(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return wide;
}

function DayBrief({ filings, day, pick }: { filings: Filing[]; day: string; pick: (id: string) => void }) {
  const { aiKey, model, openAi, shared, ready } = useDesk(), auto = ready && shared && !aiKey, enough = filings.length >= 5;
  const [b, setB] = useState<{ day: string; at: number; brief: Brief } | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const latest = Math.max(0, ...filings.map((f) => f.at)), by = new Map(filings.map((f) => [f.id, f]));
  const run = async () => {
    if (!aiKey) return openAi();
    setBusy(true); setBad("");
    try { setB({ day, at: latest, brief: await briefDay(gemini(aiKey, model), filings) }); } catch (e) { setBad((e as Error).message); }
    setBusy(false);
  };
  // Signal's own AI writes the brief every half hour. This only fetches it.
  useEffect(() => {
    if (!auto || !enough) return;
    let live = true;
    const get = () => fetch("/api/brief").then(async (r) => { const v = await r.json(); if (!r.ok) throw new Error(v.error); if (live) { setB(v); setBad(""); } }).catch((e: Error) => { if (live) setBad(e.message); });
    get(); const t = setInterval(() => { if (!document.hidden) get(); }, 600_000);
    return () => { live = false; clearInterval(t); };
  }, [auto, enough]);
  const now = b?.day === day ? b : null;
  return (
    <section className="panel brief">
      <h2>The day in short</h2>
      {now ? <>
        {now.brief.lines.length ? <ul>{now.brief.lines.map((l) => <li key={l.says}>{l.says} <span className="refs">{l.refs.map((id) => by.get(id)).filter((f) => !!f).map((f) => <button key={f.id} type="button" onClick={() => pick(f.id)}>{f.company.replace(/ Ltd$/, "")}</button>)}</span></li>)}</ul> : <p className="quiet">Nothing Gemini wrote could be matched to today&apos;s filings, so nothing is shown.</p>}
        <p className="quiet">Written by AI from the one-line descriptions, up to {clock(now.at)}.</p>
        {!auto && latest > now.at && <Button variant="secondary" size="sm" label="Write it again" isLoading={busy} onClick={run} />}
      </> : <><p className="quiet">AI picks out the day&apos;s biggest events and links each one to its filing.</p>{auto ? !bad && <p className="reading">{enough ? "Gemini is reading today's filings." : "It starts once a few filings are in."}</p> : <Button variant="primary" size="sm" label={aiKey ? "Write today's brief" : "Set up AI"} isLoading={busy} isDisabled={!filings.length} onClick={run} />}</>}
      {bad && <p className="bad" role="status">{bad}</p>}
    </section>
  );
}

const Mini = ({ title, href, note, children }: { title: string; href: string; note?: string; children: React.ReactNode }) => (
  <section className="panel mini"><h2><Link href={href}>{title}</Link>{note && <span>{note}</span>}</h2>{children}</section>
);

export default function Desk({ first, coming, days }: { first: Snapshot | null; coming: Dated[]; days: number }) {
  const { snap, missed, late, checking } = useLive(first);
  const [view, setView] = useState<View>("look"), [mine, setMine] = useState(false), [large, setLarge] = useState(false);
  const [words, setWords] = useState(""), [shown, setShown] = useState(PAGE), [open, setOpen] = useState<string | null>(null), [drawer, setDrawer] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef({ day: first?.day ?? "", ids: new Set(first?.filings.map((f) => f.id)) }), rows = useRef<HTMLOListElement>(null);
  const { followed } = useDesk(), wide = useWide();

  /* What is new since the page was opened, worked out when a fresh copy of the feed arrives. */
   
  useEffect(() => {
    if (!snap) return;
    const ids = snap.filings.map((f) => f.id);
    if (seen.current.day !== snap.day) { seen.current = { day: snap.day, ids: new Set(ids) }; setFresh(new Set()); return; }
    setFresh(new Set(ids.filter((i) => !seen.current.ids.has(i))));
  }, [snap]);
   

  const all = useMemo(() => snap?.filings ?? [], [snap]);
  const tally = useMemo(() => { const by = {} as Record<Kind, number>; for (const f of all) by[f.kind] = (by[f.kind] ?? 0) + 1; return by; }, [all]);
  const worth = useMemo(() => all.filter((f) => isWorthALook(f.kind)), [all]);
  const find = words.trim().toLowerCase();
  const matching = useMemo(() => all.filter((f) => {
    if (mine && !followed.includes(f.code)) return false;
    if (large && (f.size ?? 0) < 2) return false;
    // A search or a followed company looks through everything, routine filings included.
    if (view === "look" ? !(find || mine) && !isWorthALook(f.kind) : f.kind !== view) return false;
    return !find || `${f.company} ${f.text} ${f.code} ${f.ticker ?? ""} ${f.sector ?? ""}`.toLowerCase().includes(find);
  }), [all, view, mine, large, followed, find]);
  // The 500 largest companies come first, unless the reader is looking for something in particular.
  const split = !find && !mine && !large;
  const [list, top] = useMemo(() => { if (!split) return [matching, 0] as const; const big = matching.filter((f) => (f.size ?? 0) >= 2); return [[...big, ...matching.filter((f) => (f.size ?? 0) < 2)], big.length] as const; }, [matching, split]);
  const current = all.find((f) => f.id === open) ?? (wide ? list[0] : undefined);

  // A phone shows fewer rows at first, so the panels under the list stay in reach.
  const showing = wide === false ? shown - 45 : shown;

  const pick = useCallback((id: string) => { setOpen(id); if (wide === false) setDrawer(true); }, [wide]);
  const step = (by: number) => {
    const i = Math.max(0, Math.min(list.length - 1, list.findIndex((f) => f.id === current?.id) + by)); if (!list[i]) return;
    setOpen(list[i].id); if (i >= shown) setShown(i + PAGE);
    requestAnimationFrame(() => rows.current?.querySelector(`[data-id="${CSS.escape(list[i].id)}"]`)?.scrollIntoView({ block: "nearest" }));
  };
  useHotkeys([{ keys: "j", onPress: () => step(1) }, { keys: "k", onPress: () => step(-1) }]);
  const choose = (v: View) => { setView(v); setShown(PAGE); };

  if (!snap) return <section className="empty"><h1>{missed ? "BSE's feed isn't answering" : "Reading today's filings"}</h1><p>{missed ? "Signal tries again every minute while this page is open." : "This takes a few seconds."}</p></section>;

  const orders = worth.filter((f) => f.kind === "order"), won = orders.reduce((n, f) => n + inCrore(f.amount), 0);
  const trouble = worth.filter((f) => f.kind === "trouble"), opened = all.filter((f) => f.opened).length, s = snap.sensex;
  const line = (f: Filing) => <li key={f.id}><button type="button" onClick={() => pick(f.id)}><b>{f.company}</b><span>{f.amount ?? clock(f.at)}</span><em>{says(f)}</em></button></li>;

  return (
    <div className="desk">
      <section className="lead">
        <div>
          <p className="line"><span>{longDay(snap.day)}</span><Live at={snap.readAt} day={snap.day} missed={missed} late={late} checking={checking} />{s && <Sensex s={s} />}</p>
          <h1>{count(snap.total)} notices today. {worth.length === 0 ? "None" : count(worth.length)} worth a look.</h1>
          {opened > 0 && <p className="line">Signal opened {opened} PDF{opened === 1 ? "" : "s"} whose descriptions gave no details.</p>}
        </div>
        <Noise filings={all} until={snap.readAt} />
      </section>

      <section className="panel tape" aria-label="Today's filings">
        <div className="tools">
          <TextInput type="search" label="Filter filings" isLabelHidden placeholder="Filter by company, word or sector" value={words} onChange={(v) => { setWords(v); setShown(PAGE); }} hasClear width="100%" startIcon="search" />
          <ToggleButton label="Top 500 only" isPressed={large} onPressedChange={() => { setLarge(!large); setShown(PAGE); }} />
          <ToggleButton label={followed.length ? `Following ${followed.length}` : "Following"} isPressed={mine} onPressedChange={() => { setMine(!mine); setShown(PAGE); }} />
        </div>
        <div className="kinds" role="group" aria-label="Show one kind of filing">
          <button type="button" aria-pressed={view === "look"} onClick={() => choose("look")}>Worth a look <b>{worth.length}</b></button>
          {[...ORDER, "unsorted" as const, "routine" as const].filter((k) => tally[k]).map((k) => <button key={k} type="button" className={k} aria-pressed={view === k} onClick={() => choose(k)}>{KINDS[k].name} <b>{tally[k]}</b></button>)}
        </div>
        {missed && <p className="notice" role="status">BSE&apos;s feed didn&apos;t answer the last time. These filings were read at {clock(snap.readAt)}.</p>}
        <div className="scroll" tabIndex={0} aria-label="List of filings">
          {list.length === 0 ? <p className="none">{mine && !followed.length ? "You aren't following any companies yet. Open a filing and press Follow. Your list stays in this browser." : mine ? "Nothing from the companies you follow yet today." : find ? `Nothing filed today matches “${words.trim()}”.` : large ? "Nothing from the 500 largest companies here yet today." : "Nothing here yet today. Most filings arrive during the working day."}</p>
            : <ol className="rows" ref={rows}>{list.slice(0, showing).map((f, i) => (
              <li key={f.id} data-id={f.id}>{split && top > 0 && (i === 0 || i === top) && <h3>{i === 0 ? "From the 500 largest companies" : "From other companies"} <span>{i === 0 ? top : list.length - top}</span></h3>}<button type="button" aria-current={wide && current?.id === f.id ? "true" : undefined} onClick={() => pick(f.id)}>
                <time>{clock(f.at)}</time><span className="who">{f.company}{fresh.has(f.id) && <i>New</i>}</span><Tag kind={f.kind} />
                <span className="says">{says(f)}</span>{f.amount && <span className="amt">{f.amount}</span>}
              </button></li>))}</ol>}
          {list.length > showing && <div className="more"><Button variant="secondary" label={`Show ${Math.min(PAGE, list.length - showing)} more`} onClick={() => setShown(shown + PAGE)} /></div>}
        </div>
        <p className="keys"><kbd>J</kbd> <kbd>K</kbd> move through the list, <kbd>/</kbd> finds a company</p>
      </section>

      {wide && <section className="panel detail" aria-label="Filing">{current ? <FilingPanel key={current.id} f={current} /> : <p className="none">Pick a filing to read it here.</p>}</section>}
      {wide === false && <Drawer isOpen={drawer} onOpenChange={setDrawer} label={current ? current.company : "Filing"} width={560} experimental={{ isFullWidthOnMobile: true }}><div className="in-drawer"><Button variant="ghost" size="sm" label="Close" onClick={() => setDrawer(false)} />{current && <FilingPanel key={current.id} f={current} />}</div></Drawer>}

      <div className="side">
        <DayBrief filings={worth} day={snap.day} pick={pick} />
        <Mini title="Orders won" href="/track/orders" note={orders.length ? `${orders.length} today` : undefined}>
          {won > 0 && <p className="sum"><b>{sayCrore(won)}</b> across the {orders.filter((f) => f.amount).length} that gave an amount</p>}
          {orders.length ? <ul>{[...orders].sort((a, b) => inCrore(b.amount) - inCrore(a.amount)).slice(0, 4).map(line)}</ul> : <p className="quiet">None yet today.</p>}
        </Mini>
        <Mini title="Trouble" href="/track/trouble" note={trouble.length ? `${trouble.length} today` : undefined}>{trouble.length ? <ul>{trouble.slice(0, 4).map(line)}</ul> : <p className="quiet">None yet today.</p>}</Mini>
        <Mini title="Results coming up" href="/dates">
          {coming.length ? <ul className="next">{coming.map((f) => <li key={f.id}><Link href={`/company/${f.code}`} prefetch={false}><b>{f.company}</b><span>{shortDay(f.meets!)}</span></Link></li>)}</ul> : <p className="quiet">No dates announced yet.</p>}
          <p className="quiet">From dates announced over the {days} day{days === 1 ? "" : "s"} Signal has kept.</p>
        </Mini>
      </div>
    </div>
  );
}
