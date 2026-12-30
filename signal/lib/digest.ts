import { clean, sortFiling } from "./sort.ts";
import type { Digest } from "./types.ts";

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** "Sub: Intimation of ..." on the covering letter, which can run over a few lines. */
export function findSubject(text: string): string | undefined {
  const m = text.match(/(?:^|\n)\s*(?:sub(?:ject)?|reg)\s*[.:\-–]+\s*([\s\S]{8,700})/i);
  if (!m) return;
  const out: string[] = [];
  for (const line of m[1].split("\n").map(tidy)) {
    if (!line) { if (out.length) break; continue; }
    if (/^(dear|respected|sir|madam|ref\b|with reference|pursuant to the (above|captioned)|we (wish|would|hereby|are)|this is|in (terms|compliance|continuation)|further to|scrip|to,|the exchange)/i.test(line) && out.length) break;
    out.push(line);
    if (out.join(" ").length > 260) break;
  }
  const s = tidy(out.join(" ")).replace(/^[-–:.\s]+/, "");
  return s.length < 8 ? undefined : s.length > 280 ? s.slice(0, 280).replace(/\s+\S*$/, "") + "…" : s;
}

const MONEY = /(?:rs\.?|inr|₹|usd|us\$|\$|eur|€)\s*[\d,]+(?:\.\d+)?\s*(?:\/-)?\s*(?:crores?|crs?\b|lakhs?|lacs?|million|mn\b|billion|bn\b)?/i;
const BIG = /\b(crores?|lakhs?|lacs?|million|billion|mn|bn)\b/i;
const ACT = /\b(approved|appointed|resign(ed|ation)|awarded|received|acquir(e|ed|ing)|allotted|declared|recommended|commenced|executed|entered into|default(ed)?|penalty|imposed|upgraded|downgraded|reaffirmed|terminated|incorporated)\b/i;
const DULL = /\b(cin|gstin|registered office|paid[- ]up|authori[sz]ed (share )?capital|face value|din\b|membership no|scrip code|symbol|tel|phone|e-?mail|website|www\.|yours (faithfully|truly|sincerely)|digitally signed|for your (information|record)|take (the same|this|it) on (your )?record|kindly take|disclosure requirements\) regulations|sebi (master )?circular|page \d+ of)\b/i;

/** The sentences worth reading first: ones with a real figure or a decision. Their words are never changed. */
export function keyLines(pages: string[], subject = ""): Digest["lines"] {
  const seen = new Set<string>(), found: { page: number; text: string; score: number; order: number }[] = [];
  let order = 0;
  pages.slice(0, 12).forEach((p, i) => {
    for (const raw of p.split(/\n\s*\n|\n(?=dear )/i).flatMap((block) => tidy(block).split(/(?<=[a-z0-9)%"”]{2}[.;])\s+(?=["“(]?[A-Z₹])/))) {
      const text = tidy(raw), key = text.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 80);
      order++;
      if (text.length < 40 || text.length > 420 || seen.has(key) || DULL.test(text)) continue;
      if (subject && key && subject.toLowerCase().replace(/[^a-z0-9]/g, "").includes(key)) continue;
      const score = (MONEY.test(text) ? 2 : 0) + (BIG.test(text) && /\d/.test(text) ? 2 : 0) + (ACT.test(text) ? 1.5 : 0) + (/\d+(\.\d+)?\s?%/.test(text) ? 1 : 0) - i * 0.25;
      if (score < 1.5) continue;
      seen.add(key); found.push({ page: i + 1, text, score, order });
    }
  });
  return found.sort((a, b) => b.score - a.score).slice(0, 5).sort((a, b) => a.order - b.order).map(({ page, text }) => ({ page, text }));
}

export function digest(id: string, pages: string[]): Digest {
  const all = pages.join("\n"), scanned = all.replace(/\s/g, "").length < 60 * Math.max(1, Math.min(pages.length, 3));
  if (scanned) return { id, pages: pages.length, scanned, lines: [] };
  const found = pages.slice(0, 3).map(findSubject).find(Boolean), subject = found && clean(found);
  const out: Digest = { id, pages: pages.length, scanned, lines: keyLines(pages, subject) };
  if (subject) {
    out.subject = subject;
    const { kind } = sortFiling(found!);
    if (kind !== "unsorted" && kind !== "other") out.kind = kind;
  }
  return out;
}
