// Temporary: finds out how the feeds can be read from the server. Removed before release.
import http2 from "node:http2";
import https from "node:https";
import zlib from "node:zlib";
const UA = "Mozilla/5.0 (compatible; SignalFeedReader/1.0; +https://github.com/kartikaygiri)";
const HEAD = { "user-agent": UA, accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8", "accept-language": "en-IN,en;q=0.9", "accept-encoding": "gzip" };
const un = (b: Buffer, enc?: string) => (enc === "gzip" ? zlib.gunzipSync(b) : b).toString("utf8");
type R = { how: string; status?: number; ms: number; body?: string; error?: string };
function h2(url: string): Promise<R> {
  const u = new URL(url), t = Date.now();
  return new Promise((ok) => {
    const c = http2.connect(u.origin);
    const end = (r: Omit<R, "how" | "ms">) => { ok({ how: "h2", ms: Date.now() - t, ...r }); c.destroy(); };
    setTimeout(() => end({ error: "timeout" }), 12000).unref();
    c.on("error", (e) => end({ error: String(e) }));
    const s = c.request({ ":path": u.pathname, ...HEAD });
    const chunks: Buffer[] = []; let status = 0, enc: string | undefined;
    s.on("response", (h) => { status = Number(h[":status"]); enc = h["content-encoding"] as string; });
    s.on("data", (d) => chunks.push(d)); s.on("error", (e) => end({ error: String(e) }));
    s.on("end", () => { try { end({ status, body: un(Buffer.concat(chunks), enc) }); } catch (e) { end({ status, error: String(e) }); } });
  });
}
function h1(url: string): Promise<R> {
  const t = Date.now();
  return new Promise((ok) => {
    const end = (r: Omit<R, "how" | "ms">) => ok({ how: "h1", ms: Date.now() - t, ...r });
    const q = https.get(url, { headers: HEAD, timeout: 12000 }, (s) => {
      const chunks: Buffer[] = []; s.on("data", (d) => chunks.push(d));
      s.on("end", () => { try { end({ status: s.statusCode, body: un(Buffer.concat(chunks), s.headers["content-encoding"]) }); } catch (e) { end({ error: String(e) }); } });
    });
    q.on("timeout", () => { q.destroy(); end({ error: "timeout" }); }); q.on("error", (e) => end({ error: String(e) }));
  });
}
const N = "https://nsearchives.nseindia.com/content/RSS/";
const FILES = ["Online_announcements.xml", "Board_Meetings.xml", "Corporate_action.xml"];
export async function probe(req: Request) {
  const raw = new URL(req.url).searchParams.get("raw");
  if (raw !== null) { const r = await h2(N + (FILES[Number(raw)] ?? FILES[0])); return new Response(r.body ?? JSON.stringify(r), { headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
  const urls = [N + FILES[1], "https://www.bseindia.com/data/xml/sensexrss.xml", "https://www.bseindia.com/data/xml/notices.xml"];
  const out = await Promise.all(urls.flatMap((u) => [h1(u).then((r) => ({ u, ...r })), h2(u).then((r) => ({ u, ...r }))]));
  return Response.json({ region: process.env.VERCEL_REGION, out: out.map((o) => ({ ...o, bytes: o.body?.length, body: o.body?.slice(0, 300) })) });
}
