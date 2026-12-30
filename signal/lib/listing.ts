import type { Filing } from "./types.ts";
import list from "../data/listing.json" with { type: "json" };

/** By market value on BSE: 3 for the 100 largest, 2 for the next 400, 1 for the rest, 0 not known */
export type Size = 0 | 1 | 2 | 3;
export type Listed = { ticker: string; name: string; sector: string; size: Size };

/** One spelling for a company's name, so "ABC (India) Limited" and "ABC India Ltd" meet. */
export const plain = (name: string) =>
  name.toLowerCase().replace(/&/g, " and ").replace(/\(india\)/g, "india").replace(/\b(limited|ltd|the|company|co|corporation|corp)\b\.?/g, " ").replace(/[^a-z0-9]/g, "");

const rows = list.companies as [string, string, number, Size][];
const make = ([ticker, name, sector, size]: (typeof rows)[number]): Listed => ({ ticker, name, sector: list.sectors[sector], size });
const names = new Map(rows.map((r) => [plain(r[1]), r]));
const tickers = new Map(rows.map((r) => [r[0], r]));

export const byName = (name: string) => { const r = names.get(plain(name)); return r && make(r); };
export const byTicker = (t: string) => { const r = tickers.get(t.toUpperCase()); return r && make(r); };
export const everyone = () => rows.map((r) => [r[0], r[1], r[2], r[3]] as const);
export const SECTORS = list.sectors;

/** Adds the ticker, sector and size where the open company list knows them. */
export function place<T extends Filing>(f: T): T {
  const c = byName(f.company);
  return c ? { ...f, ticker: c.ticker, ...(c.sector ? { sector: c.sector } : {}), ...(c.size ? { size: c.size } : {}) } : f;
}
