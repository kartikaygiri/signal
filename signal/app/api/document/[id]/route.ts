import { digest } from "@/lib/digest";
import { DOC, fetchPdf, pagesOf } from "@/lib/pdf";

export const maxDuration = 60;

/** What a filing's PDF says. ?text=1 also returns the text of each page, for the visitor's own AI key to read. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!DOC.test(id)) return Response.json({ error: "Not a filing" }, { status: 400 });
  try {
    const data = await fetchPdf(id);
    if (!data) return Response.json({ error: "BSE didn't send this document" }, { status: 502, headers: { "Cache-Control": "public, s-maxage=60" } });
    const pages = await pagesOf(data);
    const body = { ...digest(id, pages), ...(new URL(req.url).searchParams.get("text") ? { text: pages } : {}) };
    // A filing never changes once it is sent, so one read serves everyone.
    return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=2592000" } });
  } catch (e) {
    console.warn("Couldn't read", id, e);
    return Response.json({ error: "This document couldn't be read" }, { status: 422, headers: { "Cache-Control": "public, s-maxage=600" } });
  }
}
