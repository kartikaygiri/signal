import { aiOn, brief, sorry } from "@/lib/ai";
import { getSnapshot } from "@/lib/snapshot";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function GET() {
  if (!aiOn()) return Response.json({ error: "AI isn't set up here" }, { status: 501 });
  const s = await getSnapshot();
  try { return Response.json(await brief(s?.day ?? ""), { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=600" } }); }
  catch (e) { console.warn("No brief", e instanceof Error ? e.message : e); return Response.json({ error: sorry(e) }, { status: 503, headers: { "Cache-Control": "public, s-maxage=120" } }); }
}
