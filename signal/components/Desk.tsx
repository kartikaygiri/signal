"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Drawer } from "@astryxdesign/core/Drawer";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { useHotkeys } from "@astryxdesign/core/hooks";
import { briefDay, type Brief } from "@/lib/insight";
import { isWorthALook, KINDS, ORDER } from "@/lib/kinds";
import { inCrore, sayCrore } from "@/lib/money";
import { clock, count, longDay, shortDay } from "@/lib/say";
import type { Dated, Filing, Kind, Snapshot } from "@/lib/types";
import { says, Tag } from "./Bits";
import FilingPanel from "./FilingPanel";
import Noise from "./Noise";
import { useDesk } from "./Shell";

type View = "look" | Kind;
const EVERY = 2 * 60 * 1000, PAGE = 60;

function useWide() {
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => { const m = matchMedia("(min-width: 1080px)"), f = () => setWide(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return wide;
}

function DayBrief({ filings, day, pick }: { filings: Filing[]; day: string; pick: (id: string) => void }) {
  const { aiKey, model, openAi } = useDesk();
  const [b, setB] = useState<{ day: string; at: number; brief: Brief } | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const latest = Math.max(0, ...filings.map((f) => f.at)), by = new Map(filings.map((f) => [f.id, f]));
  const run = async () => {
    if (!aiKey) return openAi();
    setBusy(true); setBad("");
    try { setB({ day, at: latest, brief: await briefDay(aiKey, model, filings) }); } catch (e) { setBad((e as Error).message); }
    setBusy(false);
  };
  const now = b?.day === day ? b : null;
  return (
    <section className="panel brief">
      <h2>The day in short</h2>
      {now ? <>
        {now.brief.lines.length ? <ul>{now.brief.lines.map((l) => <li key={l.says}>{l.says} <span className="refs">{l.refs.map((id) => by.get(id)).filter((f) => !!f).map((f) => <button key={f.id} type="button" onClick={() => pick(f.id)}>{f.company.replace(/ Ltd$/, "")}</button>)}</span></li>)}</ul> : <p className="quiet">Nothing Gemini wrote could be matched to today&apos;s filings, so nothing is shown.</p>}
        <p className="quiet">Written by AI from the one-line descriptions, up to {clock(now.at)}.</p>
        {latest > now.at && <Button variant="secondary" size="sm" label="Write it again" isLoading={busy} onClick={run} />}
      </> : <><p className="quiet">AI picks out the day&apos;s biggest events and links each one to its filing.</p><Button variant="primary" size="sm" label={aiKey ? "Write today's brief" : "Set up AI"} isLoading={busy} isDisabled={!filings.length} onClick={run} /></>}
      {bad && <p className="bad" role="status">{bad}</p>}
    </section>
  );
}

const Mini = ({ title, href, note, children }: { title: string; href: string; note?: string; children: React.ReactNode }) => (
  <section className="panel mini"><h2><Link href={href}>{title}</Link>{note && <span>{note}</span>}</h2>{children}</section>
);

export default function Desk({ first, coming, days }: { first: Snapshot | null; coming: Dated[]; days: number }) {
  const [snap, setSnap] = useState(first), [missed, setMissed] = useState(false);
  const [view, setView] = useState<View>("look"), [mine, setMine] = useState(false), [large, setLarge] = useState(false);
  const [words, setWords] = useState(""), [shown, setShown] = useState(PAGE), [open, setOpen] = useState<string | null>(null), [drawer, setDrawer] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef(new Set(first?.filings.map((f) => f.id))), rows = useRef<HTMLOListElement>(null);
  const { followed } = useDesk(), wide = useWide();

  useEffect(() => {
    let last = Date.now();
    const check = async () => {
      last = Date.now();
      try {
        const r = await fetch("/api/filings"); if (!r.ok) throw new Error();
        const next: Snapshot = await r.json(); setMissed(false);
        setSnap((was) => {
          if (was && (next.day < was.day || (next.day === was.day && next.readAt < was.readAt))) return was;
          if (!was || next.day !== was.day) { seen.current = new Set(next.filings.map((f) => f.id)); setFresh(new Set()); }
          else setFresh(new Set(next.filings.filter((f) => !seen.current.has(f.id)).map((f) => f.id)));
          return next;
        });
      } catch { setMissed(true); }
    };
    check();
    const t = setInterval(() => { if (!document.hidden) check(); }, EVERY);
    const back = () => { if (!document.hidden && Date.now() - last > EVERY) check(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, []);

  const all = useMemo(() => snap?.filings ?? [], [snap]);
  const tally = useMemo(() => { const by = {} as Record<Kind, number>; for (const f of all) by[f.kind] = (by[f.kind] ?? 0) + 1; return by; }, [all]);
  const worth = useMemo(() => all.filter((f) => isWorthALook(f.kind)), [all]);
  const find = words.trim().toLowerCase();
  const list = useMemo(() => all.filter((f) => {
    if (mine && !followed.includes(f.code)) return false;
    if (large && (f.size ?? 0) < 2) return false;
    // A search or a followed company looks through everything, routine filings included.
    if (view === "look" ? !(find || mine) && !isWorthALook(f.kind) : f.kind !== view) return false;
    return !find || `${f.company} ${f.text} ${f.code} ${f.ticker ?? ""} ${f.sector ?? ""}`.toLowerCase().includes(find);
  }), [all, view, mine, large, followed, find]);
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

  if (!snap) return <section className="empty"><h1>{missed ? "BSE's feed isn't answering" : "Reading today's filings"}</h1><p>{missed ? "Signal tries again every two minutes while this page is open." : "This takes a few seconds."}</p></section>;

  const orders = worth.filter((f) => f.kind === "order"), won = orders.reduce((n, f) => n + inCrore(f.amount), 0);
  const trouble = worth.filter((f) => f.kind === "trouble"), opened = all.filter((f) => f.opened).length, s = snap.sensex;
  const line = (f: Filing) => <li key={f.id}><button type="button" onClick={() => pick(f.id)}><b>{f.company}</b><span>{f.amount ?? clock(f.at)}</span><em>{says(f)}</em></button></li>;

  return (
    <div className="desk">
      <section className="lead">
        <div>
          <p className="line"><span>{longDay(snap.day)}</span><span>BSE feed at {clock(snap.readAt)}</span>{s && <span>SENSEX {s.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })} <b className={s.change < 0 ? "down" : "up"}>{s.change < 0 ? "−" : "+"}{Math.abs(s.percent).toFixed(2)}%</b></span>}</p>
          <h1>{count(snap.total)} notices today. {worth.length === 0 ? "None" : count(worth.length)} worth a look.</h1>
          {opened > 0 && <p className="line">Signal opened {opened} PDF{opened === 1 ? "" : "s"} whose descriptions gave no details.</p>}
        </div>
        <Noise filings={all} until={snap.readAt} />
      </section>

      <section className="panel tape" aria-label="Today's filings">
        <div className="tools">
          <TextInput type="search" label="Filter filings" isLabelHidden placeholder="Filter by company, word or sector" value={words} onChange={(v) => { setWords(v); setShown(PAGE); }} hasClear width="100%" startIcon="search" />
          <ToggleButton label="Larger companies" isPressed={large} onPressedChange={() => { setLarge(!large); setShown(PAGE); }} />
          <ToggleButton label={followed.length ? `Following ${followed.length}` : "Following"} isPressed={mine} onPressedChange={() => { setMine(!mine); setShown(PAGE); }} />
        </div>
        <div className="kinds" role="group" aria-label="Show one kind of filing">
          <button type="button" aria-pressed={view === "look"} onClick={() => choose("look")}>Worth a look <b>{worth.length}</b></button>
          {[...ORDER, "unsorted" as const, "routine" as const].filter((k) => tally[k]).map((k) => <button key={k} type="button" className={k} aria-pressed={view === k} onClick={() => choose(k)}>{KINDS[k].name} <b>{tally[k]}</b></button>)}
        </div>
        {missed && <p className="notice" role="status">BSE&apos;s feed didn&apos;t answer the last time. These filings were read at {clock(snap.readAt)}.</p>}
        <div className="scroll" tabIndex={0} aria-label="List of filings">
          {list.length === 0 ? <p className="none">{mine && !followed.length ? "You aren't following any companies yet. Open a filing and press Follow. Your list stays in this browser." : mine ? "Nothing from the companies you follow yet today." : find ? `Nothing filed today matches “${words.trim()}”.` : large ? "Nothing from a larger company here yet today." : "Nothing here yet today. Most filings arrive during the working day."}</p>
            : <ol className="rows" ref={rows}>{list.slice(0, showing).map((f) => (
              <li key={f.id} data-id={f.id}><button type="button" aria-current={wide && current?.id === f.id ? "true" : undefined} onClick={() => pick(f.id)}>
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
