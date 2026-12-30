import { headers } from "next/headers";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const UA = "Mozilla/5.0 (compatible; SignalFeedReader/2.0; +https://github.com/kartikaygiri/signal)";
async function get(url: string) {
  const t = Date.now();
  try { const r = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store", signal: AbortSignal.timeout(15000) }); const b = await r.text(); return { url, status: r.status, ms: Date.now() - t, size: b.length, tags: [r.headers.get("etag"), r.headers.get("last-modified")], items: (b.match(/<item>/g) ?? []).length, built: b.match(/<lastBuildDate>(.*?)</)?.[1], head: b.slice(0, 1500) }; } catch (e) { return { url, error: String(e), cause: String((e as Error).cause ?? "") }; }
}
export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== "preview") return new Response(null, { status: 404 });
  const what = new URL(req.url).searchParams.get("what");
  if (what === "ai") {
    const token = (await headers()).get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
    const out: unknown[] = [{ oidc: !!token, gemini: !!process.env.GEMINI_API_KEY }];
    if (token) for (const model of ["google/gemini-3.1-flash-lite", "google/gemini-2.5-flash-lite", "openai/gpt-5-nano", "alibaba/qwen3.7-flash"]) {
      const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: [{ role: "user", content: "Reply with the single word: ready" }], max_tokens: 200 }) });
      out.push({ model, status: r.status, body: (await r.text()).slice(0, 700) });
    }
    return Response.json(out);
  }
  return Response.json(await Promise.all([
    "https://nsearchives.nseindia.com/content/RSS/Online_announcements.xml", "https://nsearchives.nseindia.in/content/RSS/Online_announcements.xml",
    "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv", "https://nsearchives.nseindia.com/emerge/corporates/content/SME_EQUITY_L.csv", "https://niftyindices.com/IndexConstituent/ind_nifty500list.csv", "https://nsearchives.nseindia.com/content/indices/ind_nifty500list.csv",
    "https://www.bseindia.com/data/xml/announcements.xml", "https://www.bseindia.com/data/xml/sensexrss.xml",
  ].map(get)));
}
