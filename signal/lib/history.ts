import "server-only";
import { cache } from "react";
import { readFile } from "node:fs/promises";
import { place } from "./listing.ts";
import type { Dated, Filing } from "./types.ts";

/* Earlier days are plain JSON files in this repository, written once a night by .github/workflows/keep-day.yml.
   Reading them from GitHub means a new day needs no new deployment and Signal needs no database. */
const FROM = process.env.SIGNAL_HISTORY_URL ?? "https://raw.githubusercontent.com/kartikaygiri/signal/main/history";
const DAYS = 45;

async function get<T>(file: string, revalidate: number): Promise<T | null> {
  try {
    if (process.env.SIGNAL_HISTORY_DIR) return JSON.parse(await readFile(`${process.env.SIGNAL_HISTORY_DIR}/${file}`, "utf8"));
    const r = await fetch(`${FROM}/${file}`, { next: { revalidate }, signal: AbortSignal.timeout(8000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/** Filings worth a look from earlier days, newest first. Empty if GitHub can't be reached. */
export const getHistory = cache(async (): Promise<{ days: string[]; filings: Dated[] }> => {
  const days = ((await get<string[]>("index.json", 1800)) ?? []).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().reverse().slice(0, DAYS);
  const kept = await Promise.all(days.map(async (day) => ((await get<{ filings: Filing[] }>(`${day}.json`, 86400))?.filings ?? []).map((f) => ({ ...place(f), day }))));
  return { days: days.filter((_, i) => kept[i].length), filings: kept.flat() };
});

/** Today's filings joined to the earlier ones, with today counted once. */
export function together(day: string, today: Filing[], past: Dated[]): Dated[] {
  return [...today.map((f) => ({ ...f, day })), ...past.filter((f) => f.day !== day)];
}
