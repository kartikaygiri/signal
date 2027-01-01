import "server-only";
import { unstable_cache } from "next/cache";
import { AiError, briefDay, gemini, MODELS, readFiling, type Run } from "./insight.ts";
import { isWorthALook } from "./kinds.ts";
import { fetchPdf, pagesOf } from "./pdf.ts";
import { getHistory, together } from "./history.ts";
import { getSnapshot } from "./snapshot.ts";

/* Signal's own AI. It needs one free Gemini key, kept in the GEMINI_API_KEY setting on the server and never sent to a browser.
   Each filing is read once and the answer is kept for everyone, so the free allowance goes a long way. */
export const aiOn = () => !!process.env.GEMINI_API_KEY;

/** Asks one model, and the other one if that is busy. */
const asking = (models: (string | undefined)[], wait: number): Run => async (words, signal) => {
  let last: unknown;
  for (const id of new Set(models)) {
    if (!id) continue;
    try { return await gemini(process.env.GEMINI_API_KEY ?? "", id)(words, signal ?? AbortSignal.timeout(wait)); }
    catch (e) { last = e; if (e instanceof AiError && [400, 401, 403].includes(e.status)) break; }
  }
  throw last;
};
const ids = MODELS.map((m) => m.id);
export const ask = asking([process.env.GEMINI_MODEL, ...ids], 45_000);
/** The day in short is written at most twice an hour and everyone sees it, so the more careful model goes first. */
const askCarefully = asking([process.env.GEMINI_MODEL, ...[...ids].reverse()], 25_000);
/** What a visitor is told. Nothing about the key or Google's own message goes out. */
export const sorry = (e: unknown) => (e instanceof AiError && e.status === 429 ? "Signal's free AI allowance is used up for the moment. Try again later." : "The AI couldn't read this just now. Try again in a minute.");

/** The company behind a filing, only for filings Signal shows. Stops the AI being used on anything else. */
export async function known(id: string): Promise<string | null> {
  const [snap, past] = await Promise.all([getSnapshot(), getHistory()]);
  return together(snap?.day ?? "", snap?.filings ?? [], past.filings).find((f) => f.id === id)?.company ?? null;
}
export async function textOf(id: string): Promise<string[]> {
  const data = await fetchPdf(id);
  if (!data) throw new Error("No document");
  return pagesOf(data);
}
export const explain = unstable_cache(async (id: string, company: string) => {
  const r = await readFiling(ask, company, await textOf(id));
  if (!r.points.length) throw new Error("Nothing in the answer matched the document");
  return r;
}, ["explain-1"], { revalidate: 60 * 60 * 24 * 30 });

/** The day in short, written again at most every half hour. */
export const brief = unstable_cache(async (day: string) => {
  const s = await getSnapshot(), worth = (s?.filings ?? []).filter((f) => isWorthALook(f.kind));
  if (!s || s.day !== day || worth.length < 5) throw new Error("Too little to sum up");
  const b = await briefDay(askCarefully, worth);
  if (!b.lines.length) throw new Error("Nothing in the answer matched the filings");
  return { day, at: s.readAt, brief: b };
}, ["brief-2"], { revalidate: 1800 });
