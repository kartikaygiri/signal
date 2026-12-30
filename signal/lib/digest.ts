import { clean, findAmount, saysNothing, sortFiling } from "./sort.ts";
import { inCrore } from "./money.ts";
import type { Digest } from "./types.ts";

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
const cut = (s: string, most: number) => (s.length > most ? s.slice(0, most).replace(/\s+\S*$/, "") + "…" : s);

/** Some PDFs store joined letters under odd codes, so "settlement" comes out as "seƩlement". */
export const fixLetters = (t: string) => t.replace(/[ﬀ-ﬆ]/g, (c) => c.normalize("NFKC")).replace(/Ɵ/g, "ti").replace(/Ʃ/g, "tt").replace(/ϐ/g, "f");

/** Some scans put every word on its own line. Their lines mean nothing, so the text is run together and cut at the usual openings. */
export function mend(page: string): string {
  const lines = page.split("\n").filter((l) => l.trim());
  if (lines.length < 40 || lines.reduce((n, l) => n + l.trim().split(/\s+/).length, 0) / lines.length > 2.2) return page;
  return tidy(page).replace(/ (?=(?:sub|subject|ref|reg) ?:|dear |this is to |we (?:wish|hereby|are) |thanking |request you )/gi, "\n\n");
}

// A line that stops here plainly goes on after a gap in the page.
const GOES_ON = /(\d ?(?:st|nd|rd|th)|\b(of|the|and|or|to|from|in|by|for|with|on|at|a|an|dated|under|worth|is|are|rs\.?|inr)|[,–(\-/])$/i;
const OPENING = /^(dear|respected|sir|madam|ref\b|with reference|pursuant to|we\b|this is|in (terms|compliance|continuation|accordance)|further to|scrip|to,|the exchange)/i;

/** "Sub: Intimation of ..." on the covering letter, which can run over a few lines. */
export function findSubject(text: string): string | undefined {
  const m = text.match(/(?:^|\n)\s*(?:sub(?:ject)?|reg)\s*[.:\-–]+\s*([\s\S]{8,900})/i);
  if (!m) return;
  const out: string[] = [];
  let gap = false;
  for (const line of m[1].split("\n").map(tidy)) {
    if (!line) { gap = out.length > 0; continue; }
    const last = out.at(-1) ?? "";
    if (out.length && (OPENING.test(line) || (gap && !/^[a-z(]/.test(line) && !GOES_ON.test(last) && last.length <= 88 && !/^(listing )?(regulations|requirements|obligations)\b/i.test(line)))) break;
    out.push(line); gap = false;
    if (out.join(" ").length > 400) break;
  }
  const s = tidy(out.join(" ")).replace(/^[-–:.\s]+/, "");
  return s.length < 8 ? undefined : cut(s, 420);
}

const MONEY = /(?:\brs\.?|\binr|₹|\busd|us\$|\$|\beur|€)\s*\d[\d,]*(?:\.\d+)?\s*(?:\/-)?\s*(?:crores?|crs?\b|lakhs?|lacs?|million|mn\b|billion|bn\b)?/i;
const BIG = /\d\s*(crores?|crs?\b|lakhs?|lacs?|million|billion|mn|bn)\b/i;
const ACT = /\b(approved|appointed|resign(ed|ation)|awarded|received|secured|won|acquir(e|ed|ing)|allotted|declared (an?|interim|final|dividend)|recommended|commenced|executed|signed|launched|entered into|notified|revised|default(ed)?|penalty|imposed|upgraded|downgraded|reaffirmed|terminated|incorporated|incident|shut down|dropped|investment of|investigation|clarification on|material impact|remain closed)\b/i;
const DULL = /\b(cin|gstin|registered office|paid[- ]up|authori[sz]ed (share )?capital|face value|din\b|membership no|scrip code|symbol|tel\b|phone|e-?mail\s*(id|[:–-])|website|www\.|yours (faithfully|truly|sincerely)|digitally signed|(for|on|to) (your|the) (kind )?(information|records?)|take (the same|the above|this|it)\b|kindly|disclosure requirements\) regulations|sebi (master )?circular|page \d+ of|annexure|meeting .{0,30}?(?:commenced|started|concluded))\b|\b\d{3} ?\d{3}$|:$/i;
// The questions in the forms SEBI asks companies to fill in. The answer follows on the same line or the next.
const ASKS = "(?:type of (?:communication|securities|issuance)|date (?:of|and time of)|authority from|name(?:\\(s\\))? of the|nature (?:and|of)|brief (?:summary|details|profile)|period for|expected (?:financial|quantum)|details of|actions?(?:\\(s\\))? taken|any other|impact on|whether |broad (?:commercial )?consideration|time period|significant terms|reasons? for|total (?:number|amount))";
const ROW = new RegExp(`^(?:\\(?\\d{1,2}[.)]?\\s+[A-Za-z]|\\(?(?:[a-l]|[ivx]{1,4})[.)]?\\s+${ASKS}|${ASKS})`, "i");
const SPLIT = new RegExp(`\\n\\s*\\n|\\n(?=dear )|\\n(?=\\(?\\d{1,2}[.)] ?[A-Za-z])|\\n(?=[-•●▪➢] ?)|\\n(?=(?:\\(?(?:\\d{1,2}|[a-l]|[ivx]{1,4})[.)]?\\s+)?${ASKS})`, "i");

/** Paragraphs of one page. Joins lines a wide gap has split, and gives each row of a table its own paragraph. */
function paragraphs(page: string): string[] {
  const out: string[] = [];
  let last = 0; // how long the line before the gap was: a full line that doesn't end a sentence goes on
  for (const raw of page.split(SPLIT)) {
    const b = tidy(raw), a = out.at(-1);
    if (!b) continue;
    const open = a !== undefined && !/[.!?:]["”']?$/.test(a), row = a !== undefined && ROW.test(a);
    if (open && !ROW.test(b) && !/^[-•●▪]|^(dear|sub(ject)?\b\s*[.:])/i.test(b) && a.length + b.length < 4000 && (/^[a-z(]/.test(b) || GOES_ON.test(a) || last > 88 || (row && a.length < 260) || (SIZE.test(a) && a.length < 160))) out[out.length - 1] = `${a} ${b}`;
    else out.push(b);
    last = tidy(raw.trimEnd().split("\n").at(-1) ?? "").length;
  }
  return out;
}

const sentences = (p: string) => ROW.test(p) ? [p] : p.split(/(?<=[a-z0-9)%"”]{2}[.;])(?<!\b(?:Ltd|Pvt|Pte|Nos?|Dr|Mr|Mrs|Ms|Smt|Shri|Co|Inc|incl|excl|viz|vs|Rs|[Aa]pprox)\.)\s+(?=["“(]?[A-Z₹])/);
// "Pursuant to Regulation 30 ... we wish to inform you that the Company has ..." starts being useful after "that".
const TOLD = /^.{0,520}?\b(?:(?:inform(?:ed)?(?: you| the exchanges?)?|intimate(?: you)?|apprise(?: you)?|state|announce) that|(?:enclosing|submit(?:ting)?|providing|furnishing)(?: herewith)? (?:a |the )?(?:disclosure|details|information) (?:regarding|about|of)),?\s*/i;
const told = (s: string) => { const m = s.match(TOLD); return m && s.length - m[0].length >= 30 ? s.slice(m[0].length) : undefined; };
const news = (s: string) => (told(s) ?? s).replace(/^([-•●▪➢:]|dear [a-z/' ]{3,30},)\s*/i, "");
const IDLE = /\b(yours (faithfully|truly|sincerely)|kindly|website|on record)\b|(agenda|inter[- ]?alia|following|under|below|follows):$/i;
const LETTER = /^(we (refer|write|request)|dear|to,|sub|ref)\b/i;

/** The sentences worth reading first: ones with a real figure or a decision. Their words are never changed. */
export function keyLines(pages: string[], subject = ""): Digest["lines"] {
  const seen = new Set<string>(), found: { page: number; text: string; score: number; order: number }[] = [];
  let order = 0;
  pages.slice(0, 12).forEach((p, i) => {
    for (const para of paragraphs(p)) for (const raw of sentences(para)) {
      const text = news(raw), key = text.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80), row = ROW.test(text);
      order++;
      if (text.length < 40 || text.length > 640 || seen.has(key) || DULL.test(text) || /^sub(ject)?\s*[.:]/i.test(text)) continue;
      if (subject && key && subject.toLowerCase().replace(/[^a-z0-9]/g, "").includes(key)) continue;
      const figure = (MONEY.test(text) ? 2 : 0) + (BIG.test(text) ? 2 : 0);
      if (row && !figure) continue;
      const score = figure + (ACT.test(text) ? 1.5 : 0) + (raw !== text && !row ? 1 : 0) + (/\d+(\.\d+)?\s?%/.test(text) ? 1 : 0) - i * 0.25;
      if (score < 1.5) continue;
      seen.add(key); found.push({ page: i + 1, text, score, order });
    }
  });
  return found.sort((a, b) => b.score - a.score).slice(0, 5).sort((a, b) => a.order - b.order).map(({ page, text }) => ({ page, text }));
}

/** What the letter says happened, for the many filings whose subject line says nothing. */
export function findGist(pages: string[]): string | undefined {
  const text = tidy(pages.slice(0, 2).join(" "));
  const item = text.match(/news (?:item|article|report)s?\b[^“"]{0,90}[“"]([^”"]{15,250})[”"]/i);
  if (item) return `Clarification on a news report: “${item[1].trim()}”`;
  const title = text.match(/\b(?:titled|captioned|headed)\s*[-:]?\s*[“"]([^”"]{15,250})[”"]/i);
  if (title) return title[1].trim();
  // A press release without a title in the letter still has a headline on its own first page.
  if (/press release|media release/i.test(text.slice(0, 2500))) for (const p of pages.slice(1, 3)) {
    const head = paragraphs(p).find((x) => x.length > 25 && x.length < 220 && !/^(press|media) (release|statement)|^\W|p ?a ?g ?e\b|^annexure|^\d|cin\b|@|www\.|limited$|\bltd\.?$|(regd|registered|corporate) office/i.test(x));
    if (head) return head;
  }
  // "The Board approved the following" is followed by a numbered list. Its first item is the news.
  const list = pages.slice(0, 2).flatMap(paragraphs), at = list.findIndex((x) => /(approved|considered|transacted)\b.{0,90}\bfollowing\b|\binter[- ]?alia,?:?$/i.test(x)), one = at < 0 ? undefined : list.slice(at, at + 4).find((x) => /^\(?(1|i|a)[.)]\s*\S/i.test(x));
  if (one && one.length > 25) return one.replace(/^\(?\w[.)]\s*/, "").replace(/\s*\(DIN[^)]*\)/gi, "").replace(/^[a-z]/, (c) => c.toUpperCase());
  // SEBI's own form for letters from tax officers and other authorities has a line for what came in.
  const from = text.match(/type of communication received[\s:]+(.{6,200}?)\s+(?:\(?\d{1,2}[.)]?\s+)?(?:date of receipt|page \d)/i);
  if (from) return `${from[1].replace(/\s*\([^)]*\)|\s*bearing din.*$/gi, "")}${/received/i.test(from[1]) ? "" : " received"}`;
  const all = pages.slice(0, 2).flatMap(paragraphs).flatMap(sentences), long = (t: string) => t.length > 30 && t.length < 700;
  const says = all.map(told).find((t) => t && long(t) && !IDLE.test(t));
  // Otherwise the first full sentence that tells of a decision or an event.
  const did = says ?? all.map((s) => news(s).replace(/^\(?\d{1,2}[.)]\s+/, "")).find((t) => long(t) && !ROW.test(t) && !DULL.test(t.replace(/annexures?/gi, "")) && !LETTER.test(t) && ACT.test(t) && /\b(has|have|had|was|were|is|are)\b/.test(t));
  return did?.replace(/\s*\(DIN[^)]*\)/gi, "").replace(/^[a-z]/, (c) => c.toUpperCase());
}

const SIZE = /\b(?:broad(?: commercial)? consideration|size of the (?:order|contract|project)|(?:order|contract|project|loi|estimated) value|value of the (?:order|contract|project)|total (?:order )?consideration)/i;
const WORTH = /\b(?:order|contract|project|loi|letter of (?:intent|award|acceptance))\b.{0,220}?\b(?:worth|value|valued at|valuing|amounting to|aggregating|for an? (?:amount|sum) of|consideration)\b/i;
const OTHER_MONEY = /order book|turnover|revenue|penalt|demand|\btax demand|paid[- ]up|earnest money|bank guarantee/i;
/** "INR 7,63,09,876/-" or "Rs. 116 Cr" after the words that name an order's size. */
const rupees = (t: string): string | undefined => {
  const m = t.match(/(?:\brs\.?|\binr|₹)\s*(\d[\d,]*(?:\.\d+)?)\s*(?:\/[-‐–]\s*)?([a-z]*)/i);
  if (!m) return;
  if (/^(cr|la|mil|bil)/i.test(m[2])) return findAmount(m[0] + (t.slice(m.index! + m[0].length).match(/^\.?/)?.[0] ?? ""));
  const n = Number(m[1].replace(/,/g, ""));
  if (n < 1e5) return;
  return n >= 1e7 ? `₹${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} crore` : `₹${(n / 1e5).toLocaleString("en-IN", { maximumFractionDigits: 2 })} lakh`;
};

/** What an order is worth, read from the form SEBI asks for or from the letter. */
export function findOrderValue(pages: string[]): string | undefined {
  const paras = pages.slice(0, 6).flatMap(paragraphs);
  for (const rule of [SIZE, WORTH]) for (const p of paras) for (const s of sentences(p)) {
    const m = s.match(rule);
    if (!m || OTHER_MONEY.test(s)) continue;
    const part = s.slice(m.index! + (rule === SIZE ? m[0].length : 0)), got = [...new Set(part.split(/(?=\brs\.?\s*\d|\binr\s*\d|₹)/i).map(rupees).filter((x) => !!x))];
    if (got.length === 1) return got[0];
    // Two amounts can be two contracts, or one with and without tax. Use a total only if the filing itself states it.
    if (got.length > 1) { const sum = got.reduce((n, x) => n + inCrore(x), 0); return paras.flatMap(sentences).map(rupees).find((x) => x && Math.abs(inCrore(x) - sum) < 0.02); }
  }
}

const THIN = /^(news|media|press)?\s*(clarification|item|report|release|update|intimation|disclosure)s?\.?$/i;

export function digest(id: string, pages: string[], company = ""): Digest {
  const all = pages.join("\n"), scanned = all.replace(/\s/g, "").length < 60 * Math.max(1, Math.min(pages.length, 3));
  if (scanned) return { id, pages: pages.length, scanned, lines: [] };
  const found = pages.slice(0, 3).map(findSubject).find(Boolean), line = found && clean(found);
  const vague = !line || THIN.test(line) || saysNothing(line.replace(/(press|media) release/gi, ""), company), gist = vague ? findGist(pages) : undefined;
  const subject = (gist && cut(gist, 230)) || line, out: Digest = { id, pages: pages.length, scanned, lines: keyLines(pages, subject) };
  if (subject) {
    out.subject = subject;
    const { kind } = sortFiling(gist ?? found!);
    if (kind !== "unsorted" && kind !== "other") out.kind = kind;
    const amount = kind === "order" ? findOrderValue(pages) ?? findAmount(subject) : undefined;
    if (amount) out.amount = amount;
  }
  return out;
}
