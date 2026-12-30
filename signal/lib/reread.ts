import { amounts, saysNothing } from "./sort.ts";
import type { Digest, Filing } from "./types.ts";

/** What changes about a filing once its PDF has been read. An "order" can turn out to be a tax demand. */
export function withPdf(f: Filing, d: Pick<Digest, "subject" | "kind" | "amount">): Filing | null {
  // When the notice lists two orders, one amount from the PDF may be only one of them.
  const amount = d.amount && !(f.kind === "order" && amounts(f.text) > 1) && { amount: d.amount };
  if (f.kind === "order" && d.kind !== "trouble") {
    // Some descriptions are only a cross-reference. The letter's own subject says more.
    const better = d.kind === "order" && d.subject && /^(and|in continuation|further to|(bse )?intimation|disclosure)\b/i.test(f.text) && { text: d.subject, opened: true as const };
    return amount || better ? { ...f, ...better, ...amount } : null;
  }
  return d.subject && !saysNothing(d.subject, f.company) ? { ...f, text: d.subject, kind: d.kind ?? "other", opened: true, ...amount } : null;
}

/** Puts reread filings back in the list. Two notices from one company about one thing become one, so an order isn't counted twice. */
export function reread(filings: Filing[], found: Map<string, Filing>): Filing[] {
  const out: Filing[] = [], at = new Map<string, number>();
  for (const old of filings) {
    const f = found.get(old.id) ?? old, key = `${f.code}|${f.kind}`, n = ["unsorted", "other", "stake", "date"].includes(f.kind) ? undefined : at.get(key);
    if (n === undefined || !(f.opened || out[n].opened)) { at.set(key, out.length); out.push(f); continue; }
    const first = out[n], better = first.opened && !f.opened && f.amount;
    out[n] = { ...first, ...(better && { text: f.text }), ...((first.amount ?? f.amount) && { amount: first.amount ?? f.amount }), also: [...(first.also ?? []), { at: f.at, link: f.link }, ...(f.also ?? [])] };
  }
  return out;
}
