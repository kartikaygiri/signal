import http from "node:http";
import https from "node:https";
import { createGunzip } from "node:zlib";

const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; SignalFeedReader/1.0; +https://github.com/kartikaygiri/signal)", Accept: "application/rss+xml, application/xml", "Accept-Encoding": "gzip" };

function once(url: string, timeout: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = (url.startsWith("http:") ? http : https).get(
      url,
      // BSE sometimes wraps a header onto a second line. Node's strict reader throws the whole answer away for that, so this one is lenient.
      { timeout, headers: HEADERS, insecureHTTPParser: true },
      (res) => {
        res.on("error", reject);
        if (res.statusCode !== 200) { res.resume(); reject(new Error(`BSE answered ${res.statusCode}`)); return; }
        const body = res.headers["content-encoding"]?.trim() === "gzip" ? res.pipe(createGunzip()) : res;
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

/** One of BSE's public feeds. A failed read is tried once more. */
export const readFeed = (url: string, timeout = 10_000) => once(url, timeout).catch(() => once(url, timeout));
