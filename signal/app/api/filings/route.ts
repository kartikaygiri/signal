import { readNow } from "@/lib/snapshot";

export const dynamic = "force-dynamic";

/**
 * BSE rewrites its feed about once a minute, so one answer is shared for a minute, and only while someone is reading.
 * After that the next reader waits for a new one. Serving the old copy first is what once showed 5 am's filings at noon.
 */
export async function GET() {
  try { return Response.json(await readNow(), { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } }); }
  catch (e) {
    console.error("Could not read BSE:", e);
    return Response.json({ error: "BSE could not be read" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
