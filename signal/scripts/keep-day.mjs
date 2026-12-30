/* Saves one day's filings to history/. Run by .github/workflows/keep-day.yml each night, and safe to run again. */
import { mkdir, readFile, writeFile } from "node:fs/promises";

const from = process.argv[2] ?? "https://signal1-mu.vercel.app/api/filings";
const dir = new URL("../../history/", import.meta.url);
const ask = () => fetch(from).then((r) => { if (!r.ok) throw new Error(`Signal answered ${r.status}`); return r.json(); });
// Signal answers with the copy it has and refreshes behind the scenes, so the first answer can be hours old. The later ones are fresh.
const fresh = async () => { await ask(); for (let i = 0; i < 2; i++) await new Promise((r) => setTimeout(r, 45_000)).then(ask); return ask(); };
const s = from.startsWith("http") ? await fresh() : JSON.parse(await readFile(from, "utf8"));
if (!/^\d{4}-\d\d-\d\d$/.test(s?.day) || !Array.isArray(s.filings)) throw new Error("That isn't a day of filings");

const file = new URL(`${s.day}.json`, dir);
await mkdir(dir, { recursive: true });
const before = await readFile(file, "utf8").then(JSON.parse, () => null);
if (before && before.readAt >= s.readAt) { console.log(`${s.day} is already saved`); process.exit(0); }

// Routine paperwork is counted, not kept.
const filings = s.filings.filter((f) => f.kind !== "routine").map(({ also, link, ticker, sector, size, ...f }) => ({ ...f, ...(ticker && { ticker }), ...(sector && { sector }), ...(size && { size }), ...(link && { link }), ...(also && { also: also.map(({ at }) => ({ at })) }) }));
const day = { day: s.day, readAt: s.readAt, total: s.total, fromCompanies: s.fromCompanies, sensex: s.sensex };
await writeFile(file, `${JSON.stringify(day).slice(0, -1)},"filings":[\n${filings.map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`);
const index = new Set(await readFile(new URL("index.json", dir), "utf8").then(JSON.parse, () => []));
index.add(s.day);
await writeFile(new URL("index.json", dir), `${JSON.stringify([...index].sort())}\n`);
console.log(`Saved ${filings.length} filings from ${s.day}`);
