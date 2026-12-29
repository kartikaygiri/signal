// Temporary: reads BSE's public RSS files from the server. Removed before release.
const FEEDS = [
  "https://www.bseindia.com/data/xml/announcements.xml",
  "https://www.bseindia.com/Data/XML/BoardMeetingsFeed.xml",
  "https://www.bseindia.com/data/XML/CorpActionFeed.xml",
  "https://www.bseindia.com/Data/XML/FinancialResultsFeed.xml",
  "https://www.bseindia.com/data/xml/sensexrss.xml",
  "https://www.bseindia.com/data/XML/CorpActionFeed.aspx",
  "https://www.bseindia.com/Data/XML/FinancialResultsFeed.aspx",
  "https://www.bseindia.com/Data/XML/BoardMeetingsFeed.aspx",
];
export async function probe(req: Request) {
  const get = async (url: string) => {
    const t = Date.now();
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; SignalFeedReader/1.0; +https://github.com/kartikaygiri)" }, signal: AbortSignal.timeout(12000), cache: "no-store" });
      const body = await r.text();
      return { url, status: r.status, type: r.headers.get("content-type"), modified: r.headers.get("last-modified"), ms: Date.now() - t, bytes: body.length, body };
    } catch (e) { return { url, error: String(e), ms: Date.now() - t }; }
  };
  const p = new URL(req.url).searchParams;
  if (p.has("raw")) {
    const r = await get(FEEDS[Number(p.get("raw"))]);
    const from = Number(p.get("from") ?? 0), body = "body" in r ? r.body! : JSON.stringify(r);
    return new Response(body.slice(from, from + 1_500_000), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const out = await Promise.all(FEEDS.map(get));
  return Response.json({ region: process.env.VERCEL_REGION, out: out.map((o) => ("body" in o ? { ...o, items: (o.body!.match(/<item/g) ?? []).length, body: o.body!.slice(0, 900) } : o)) });
}
