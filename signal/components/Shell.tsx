"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { Button } from "@astryxdesign/core/Button";
import { Kbd } from "@astryxdesign/core/Kbd";
import { useHotkeys } from "@astryxdesign/core/hooks";
import { signalTheme } from "@/theme/signal";
import { indiaNow, session } from "@/lib/market";
import { MODELS } from "@/lib/insight";
import { clock } from "@/lib/say";
import type { Mode } from "@/lib/widgets";
import AiSettings from "./AiSettings";
import Commands from "./Commands";

type Desk = {
  mode: Mode; ready: boolean; flip: () => void;
  followed: string[]; follow: (code: string) => void;
  /** Signal has its own AI key on the server, so a visitor needs none */
  shared: boolean;
  aiKey: string; model: string; saveAi: (key: string, model: string) => void; openAi: () => void;
};
const Ctx = createContext<Desk | null>(null);
export const useDesk = () => { const d = useContext(Ctx); if (!d) throw new Error("Shell is missing"); return d; };

const keep = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };
const kept = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

const PAGES = [["/", "Desk"], ["/market", "Market"], ["/track/orders", "Trackers"], ["/dates", "Calendar"]] as const;

export default function Shell({ shared, children }: { shared: boolean; children: React.ReactNode }) {
  const here = usePathname(), router = useRouter();
  const [mode, setMode] = useState<Mode>("light"), [ready, setReady] = useState(false);
  const [followed, setFollowed] = useState<string[]>([]);
  const [ai, setAi] = useState<{ key: string; model: string }>({ key: "", model: MODELS[0].id });
  const [aiOpen, setAiOpen] = useState(false), [cmd, setCmd] = useState(false);
  const [now, setNow] = useState<ReturnType<typeof indiaNow> | null>(null);

  /* What this browser remembers is only known after the page loads. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMode(document.documentElement.dataset.mode === "dark" ? "dark" : "light");
    try { const v = JSON.parse(kept("signal.follow") ?? "[]"); if (Array.isArray(v)) setFollowed(v.filter((c) => /^\d{6}$/.test(c))); } catch {}
    try { const v = JSON.parse(kept("signal.ai") ?? "null"); if (typeof v?.key === "string") setAi({ key: v.key, model: MODELS.some((m) => m.id === v.model) ? v.model : MODELS[0].id }); } catch {}
    setReady(true);
    const tick = () => setNow(indiaNow());
    tick(); const t = setInterval(tick, 10_000);
    return () => clearInterval(t);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const flip = useCallback(() => setMode((m) => { const n = m === "dark" ? "light" : "dark"; document.documentElement.dataset.mode = n; keep("signal.mode", n); return n; }), []);
  const follow = useCallback((code: string) => setFollowed((was) => { const n = was.includes(code) ? was.filter((c) => c !== code) : [...was, code]; keep("signal.follow", JSON.stringify(n)); return n; }), []);
  const saveAi = useCallback((key: string, model: string) => { setAi({ key, model }); keep("signal.ai", key ? JSON.stringify({ key, model }) : null); }, []);
  const openAi = useCallback(() => setAiOpen(true), []);
  const value = useMemo(() => ({ mode, ready, flip, followed, follow, shared, aiKey: ai.key, model: ai.model, saveAi, openAi }), [mode, ready, flip, followed, follow, shared, ai, saveAi, openAi]);

  useHotkeys([{ keys: "/", onPress: () => setCmd(true) }, { keys: "mod+k", onPress: () => setCmd(true), allowInInputs: true }]);

  const on = (href: string) => (href === "/" ? here === "/" : here.startsWith(href.startsWith("/track") ? "/track" : href));
  return (
    <Theme theme={signalTheme} mode={mode}>
      <Ctx.Provider value={value}>
        <div className="shell">
          <a className="skip" href="#main">Skip to the page</a>
          <header className="bar">
            <Link href="/" className="mark">Signal</Link>
            <button type="button" className="ask-bar" onClick={() => setCmd(true)} aria-haspopup="dialog">
              <span>Find a company or page</span><Kbd keys="/" />
            </button>
            <nav aria-label="Pages">{PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={on(href) ? "page" : undefined}>{name}</Link>)}</nav>
            <p className="now">{now && <><b>{clock(now.min)}</b> <span>{session(now)}</span></>}</p>
            <div className="bar-end">
              <Button variant="ghost" size="sm" label={mode === "dark" ? "Day" : "Night"} onClick={flip} />
              <Button variant="ghost" size="sm" label={ai.key || shared ? "AI on" : "Set up AI"} onClick={openAi} />
            </div>
          </header>
          <main id="main">{children}</main>
          <footer>
            <p>Signal explains filings; it doesn&apos;t judge them. It gives no advice, ratings or targets, and it isn&apos;t registered with SEBI or connected to BSE. It can put a filing in the wrong group, so read the filing itself before you act on it.</p>
            <p>Filings and the SENSEX: <a href="https://www.bseindia.com/rss-feed">BSE&apos;s public feeds</a>. Prices, charts and company figures: <a href="https://in.tradingview.com/" rel="noopener nofollow">TradingView</a>. Company list: <a href="https://www.bseindia.com/corporates/List_Scrips.html" rel="noopener">BSE</a>. Sectors: <a href="https://github.com/JerBouma/FinanceDatabase">FinanceDatabase</a>. Built by <a href="https://www.linkedin.com/in/kartikay-giri-144663262">Kartikay Giri</a>. <a href="https://github.com/kartikaygiri/signal">Open source</a>.</p>
          </footer>
        </div>
        <Commands isOpen={cmd} onOpenChange={setCmd} go={(to) => { if (to === "!night") flip(); else if (to === "!ai") openAi(); else router.push(to); }} />
        <AiSettings isOpen={aiOpen} onOpenChange={setAiOpen} />
      </Ctx.Provider>
    </Theme>
  );
}
