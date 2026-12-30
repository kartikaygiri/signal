import { aiOn, explain, known, sorry } from "@/lib/ai";
import { DOC } from "@/lib/pdf";

export const maxDuration = 60;

/** Signal's AI reading of one filing. Made once, then kept for everyone. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!aiOn()) return Response.json({ error: "AI isn't set up here" }, { status: 501 });
  if (!DOC.test(id)) return Response.json({ error: "Not a filing" }, { status: 400 });
  const company = await known(id);
  if (!company) return Response.json({ error: "Signal doesn't have this filing" }, { status: 404 });
  try { return Response.json(await explain(id, company), { headers: { "Cache-Control": "public, max-age=3600, s-maxage=2592000" } }); }
  catch (e) { console.warn("Couldn't explain", id, e instanceof Error ? e.message : e); return Response.json({ error: sorry(e) }, { status: 503, headers: { "Cache-Control": "public, s-maxage=60" } }); }
}
