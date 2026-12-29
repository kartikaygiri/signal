// Temporary: checks which NSE RSS feeds answer from which region. Removed before release.
const HOSTS = ["https://nsearchives.nseindia.com", "https://nsearchives.nseindia.in"];
const FILES = ["Online_announcements.xml", "Board_Meetings.xml", "Corporate_action.xml"];
export async function probe(req: Request) {
  const q = new URL(req.url).searchParams;
  const get = async (url: string) => {
    const t = Date.now();
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SignalFeedReader/1.0; +https://github.com/kartikaygiri)", Accept: "application/rss+xml, application/xml, text/xml" },
        signal: AbortSignal.timeout(9000), cache: "no-store",
      });
      const body = await r.text();
      return { url, status: r.status, ms: Date.now() - t, bytes: body.length, start: body.slice(0, 160), body };
    } catch (e) { return { url, error: String(e), ms: Date.now() - t }; }
  };
  const raw = q.get("raw");
  if (raw !== null) {
    const r = await get(`${HOSTS[0]}/content/RSS/${FILES[Number(raw)] ?? FILES[0]}`);
    return new Response("body" in r ? r.body : JSON.stringify(r), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const out = await Promise.all(HOSTS.flatMap((h) => FILES.map((f) => get(`${h}/content/RSS/${f}`))));
  return Response.json({ region: process.env.VERCEL_REGION, out: out.map((o) => ({ ...o, body: undefined })) });
}
