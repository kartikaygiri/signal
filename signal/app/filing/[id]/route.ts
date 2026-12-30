import { AGENT, DOC, PLACES } from "@/lib/pdf";

/** Sends a reader to the PDF on BSE, wherever BSE keeps it now. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!DOC.test(id)) return new Response("Not found", { status: 404 });
  for (const place of PLACES) {
    const r = await fetch(place + id, { method: "HEAD", headers: { "User-Agent": AGENT }, cache: "no-store", signal: AbortSignal.timeout(6000) }).catch(() => null);
    if (r?.ok) return Response.redirect(place + id, 302);
  }
  return Response.redirect(PLACES[1] + id, 302);
}
