import { findAmount, sortFiling } from "./sort.ts";
import type { Filing, Sensex, Snapshot } from "./types.ts";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const unescapeOnce = (s: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? all);

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? unescapeOnce(unescapeOnce(m[1].replace(/^<!\[CDATA\[|\]\]>$/g, ""))).trim() : "";
};

const MONTH = "JanFebMarAprMayJunJulAugSepOctNovDec";
function when(s: string): { day: string; at: number } | null {
  const m = s.match(/(\d{1,2})[- ]([A-Z][a-z]{2})[- ](\d{4}) (\d\d):(\d\d)/);
  if (!m) return null;
  const month = MONTH.indexOf(m[2]) / 3 + 1;
  return { day: `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`, at: Number(m[4]) * 60 + Number(m[5]) };
}

const FUND = /\b(nav|idcw|fmp|mutual fund|fixed (maturity|term) plan|etf|etfs|index fund|liquid fund|interval fund|unit movement|direct plan|regular plan|exchange traded|capital protection|bees|sif|unti movement)\b/i;
/** Shares have six-digit codes starting with 5. The rest are bonds and closed funds, and some funds share the 5 series. */
const isCompany = (code: string, title: string, text: string) =>
  /^5\d{5}$/.test(code) && !FUND.test(`${title} ${text}`) && !/^\d{8}$/.test(text.trim());

const safeLink = (s: string) => {
  try { const u = new URL(s); return u.protocol === "https:" && u.hostname === "www.bseindia.com" ? u.href : undefined; } catch { return undefined; }
};

export function readAnnouncements(xml: string): Omit<Snapshot, "sensex"> {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const built = when(tag(xml.slice(0, 2000), "lastBuildDate"));
  const groups = new Map<string, Filing>();
  let fromCompanies = 0;
  let day = "";
  for (const x of items) {
    const code = tag(x, "scripcode"), title = tag(x, "title"), raw = tag(x, "description"), t = when(tag(x, "pubDate"));
    if (t && t.day > day) day = t.day;
    if (!t || !isCompany(code, title, raw)) continue;
    fromCompanies++;
    const company = title.replace(/\s*\(\d{6}\)\s*$/, "").replace(/\s*-?\s*[$%#*]+$/, "").replace(/\s+/g, " ");
    const sorted = sortFiling(raw, company);
    const link = safeLink(tag(x, "link"));
    const f: Filing = {
      // The document's own name stays the same between reads, so a page can tell which filings are new.
      id: link?.split("/").pop() || `${code}-${t.at}-${raw.length}`,
      code, company, kind: sorted.kind, text: sorted.text, at: t.at, link,
    };
    if (sorted.meets) f.meets = sorted.meets;
    const amount = sorted.kind === "routine" || sorted.kind === "unsorted" ? undefined : findAmount(raw, sorted.kind === "order");
    if (amount) f.amount = amount;
    // The feed is newest first. Repeats from one company about one thing fold into the newest.
    const key = f.kind === "unsorted" || f.kind === "other" ? f.id : `${code}|${f.kind}|${f.kind === "stake" || f.kind === "date" ? f.text.toLowerCase() : ""}`;
    const first = groups.get(key);
    if (!first) { groups.set(key, f); continue; }
    (first.also ??= []).push({ at: f.at, link });
    if (!first.amount && f.amount) { first.amount = f.amount; first.text = f.text; }
  }
  day ||= built?.day ?? "";
  return { day, readAt: built?.at ?? 0, total: items.length, fromCompanies, filings: [...groups.values()] };
}

/** BSE writes the index as "SENSEX : 82181.98 * -337.10 (-0.41 %)". */
export function readSensex(xml: string): Sensex | null {
  const m = tag(xml.slice(xml.indexOf("<item>")), "title").match(/([\d,]+\.\d+)\s*\*\s*([+-]?[\d,.]+)\s*\(\s*([+-]?[\d.]+)\s*%/);
  if (!m) return null;
  const n = (s: string) => Number(s.replace(/,/g, ""));
  return { value: n(m[1]), change: n(m[2]), percent: n(m[3]) };
}
