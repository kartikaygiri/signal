import "server-only";
import { cache } from "react";
import { readAnnouncements, readSensex } from "./feed.ts";
import { openVague } from "./opened.ts";
import { place } from "./listing.ts";
import { readFeed } from "./read.ts";
import type { Snapshot } from "./types.ts";

// BSE's public RSS feeds: https://www.bseindia.com/rss-feed
const ANNOUNCEMENTS = "https://www.bseindia.com/data/xml/announcements.xml";
const SENSEX = "https://www.bseindia.com/data/xml/sensexrss.xml";

let last: { built: string; feed: Omit<Snapshot, "sensex"> } | null = null;
/** BSE often answers with the same feed twice. Reading 8,000 notices again would only burn time. */
function parse(xml: string) {
  const built = xml.match(/<lastBuildDate>(.*?)</)?.[1] ?? "";
  if (!built || last?.built !== built) last = { built, feed: readAnnouncements(xml) };
  return last.feed;
}

const placed = (s: Snapshot): Snapshot => ({ ...s, filings: s.filings.map(place) });

/** `time` is how long Signal may spend opening PDFs before it answers. */
async function load(time?: number): Promise<Snapshot> {
  if (process.env.SIGNAL_SAMPLE_JSON) {
    const { readFile } = await import("node:fs/promises");
    return placed(JSON.parse(await readFile(process.env.SIGNAL_SAMPLE_JSON, "utf8")));
  }
  if (process.env.SIGNAL_SAMPLE_DIR) {
    // For working offline: point this at a folder holding saved copies of the two feeds.
    const { readFile } = await import("node:fs/promises");
    const at = (f: string) => readFile(`${process.env.SIGNAL_SAMPLE_DIR}/${f}`, "utf8");
    return placed({ ...readAnnouncements(await at("announcements.xml")), sensex: readSensex(await at("sensexrss.xml")) });
  }
  const [filings, index] = await Promise.all([readFeed(ANNOUNCEMENTS), readFeed(SENSEX).catch(() => "")]);
  if (!filings.includes("<rss")) throw new Error("BSE's answer wasn't a feed");
  return openVague(placed({ ...parse(filings), sensex: index ? readSensex(index) : null }), time);
}

/** Today's filings straight from BSE, for a reader who is waiting. PDFs that don't fit in the time are opened on a later read. */
export const readNow = () => load(3000);

/**
 * Today's filings. During a build a failed read gives null so the site still ships.
 * Afterwards it throws, and Next.js keeps serving the last good page.
 */
export const getSnapshot = cache(async (): Promise<Snapshot | null> => {
  try { return await load(); } catch (e) {
    if (process.env.NEXT_PHASE === "phase-production-build") { console.warn("Building without filings:", e); return null; }
    throw e;
  }
});
