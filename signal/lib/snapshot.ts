import "server-only";
import https from "node:https";
import { cache } from "react";
import { createGunzip } from "node:zlib";
import { readAnnouncements, readSensex } from "./feed.ts";
import { openVague } from "./opened.ts";
import { place } from "./listing.ts";
import type { Snapshot } from "./types.ts";

// BSE's public RSS feeds: https://www.bseindia.com/rss-feed
const ANNOUNCEMENTS = "https://www.bseindia.com/data/xml/announcements.xml";
const SENSEX = "https://www.bseindia.com/data/xml/sensexrss.xml";

function read(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { timeout: 15000, headers: { "User-Agent": "Mozilla/5.0 (compatible; SignalFeedReader/1.0; +https://github.com/kartikaygiri/signal)", Accept: "application/rss+xml, application/xml", "Accept-Encoding": "gzip" } },
      (res) => {
        if (res.statusCode !== 200) { res.resume(); reject(new Error(`BSE answered ${res.statusCode}`)); return; }
        const body = res.headers["content-encoding"] === "gzip" ? res.pipe(createGunzip()) : res;
        const parts: Buffer[] = [];
        body.on("data", (d: Buffer) => parts.push(d));
        body.on("end", () => resolve(Buffer.concat(parts).toString("utf8")));
        body.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("BSE took too long")));
    req.on("error", reject);
  });
}

let last: { built: string; feed: Omit<Snapshot, "sensex"> } | null = null;
/** BSE often answers with the same feed twice. Reading 8,000 notices again would only burn time. */
function parse(xml: string) {
  const built = xml.match(/<lastBuildDate>(.*?)</)?.[1] ?? "";
  if (!built || last?.built !== built) last = { built, feed: readAnnouncements(xml) };
  return last.feed;
}

const placed = (s: Snapshot): Snapshot => ({ ...s, filings: s.filings.map(place) });

async function load(): Promise<Snapshot> {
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
  const [filings, index] = await Promise.all([read(ANNOUNCEMENTS), read(SENSEX).catch(() => "")]);
  if (!filings.includes("<rss")) throw new Error("BSE's answer wasn't a feed");
  return openVague(placed({ ...parse(filings), sensex: index ? readSensex(index) : null }));
}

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
