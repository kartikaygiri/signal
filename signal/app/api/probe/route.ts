// Temporary: checks which NSE RSS feeds answer from the server. Removed before release.
const FEEDS = {
  announcements: "https://nsearchives.nseindia.com/content/RSS/Online_announcements.xml",
  meetings: "https://nsearchives.nseindia.com/content/RSS/Board_Meetings.xml",
  actions: "https://nsearchives.nseindia.com/content/RSS/Corporate_action.xml",
} as const;

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const name = new URL(req.url).searchParams.get("feed") as keyof typeof FEEDS;
  if (!FEEDS[name]) return new Response("unknown feed", { status: 404 });
  const started = Date.now();
  const res = await fetch(FEEDS[name], {
    headers: { "User-Agent": "SignalPrototype/1.0 (+https://github.com/kartikaygiri)", Accept: "application/rss+xml, application/xml" },
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  const body = await res.text();
  return new Response(body, {
    status: res.status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "x-took-ms": String(Date.now() - started) },
  });
}
