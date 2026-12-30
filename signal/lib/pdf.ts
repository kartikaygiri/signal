import "server-only";
import { getDocumentProxy } from "unpdf";
import { fixLetters, mend } from "./digest.ts";

export const DOC = /^[\w-]{12,80}\.pdf$/i;
const MAX = 20 * 1024 * 1024, PAGES = 60;
// BSE keeps a filing in AttachLive on the day and moves it to AttachHis later.
export const PLACES = ["AttachLive", "AttachHis"].map((d) => `https://www.bseindia.com/xml-data/corpfiling/${d}/`);
export const AGENT = "Mozilla/5.0 (compatible; SignalFeedReader/2.0; +https://github.com/kartikaygiri/signal)";

export async function fetchPdf(id: string): Promise<Uint8Array | null> {
  if (!DOC.test(id)) return null;
  for (const place of PLACES) {
    const r = await fetch(place + id, { headers: { "User-Agent": AGENT, Accept: "application/pdf" }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (!r?.ok || Number(r.headers.get("content-length") ?? 0) > MAX) { await r?.body?.cancel(); continue; }
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length <= MAX && new TextDecoder().decode(b.slice(0, 1024)).includes("%PDF")) return b;
  }
  return null;
}

/** The text of each page, with the document's own line breaks. */
export async function pagesOf(data: Uint8Array): Promise<string[]> {
  const pdf = await getDocumentProxy(data), out: string[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, PAGES); n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    let t = "", y: number | null = null;
    for (const i of items) {
      if (!("str" in i)) continue;
      const at = i.transform[5], tall = i.height || 11;
      if (y !== null && Math.abs(at - y) > tall * 1.95 && !t.endsWith("\n\n")) t = t.replace(/\n?$/, "\n\n");
      else if (y !== null && Math.abs(at - y) > 3 && !t.endsWith("\n")) t += "\n";
      t += i.str + (i.hasEOL ? "\n" : "");
      if (i.str.trim()) y = at;
    }
    out.push(mend(fixLetters(t).replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n")));
  }
  await pdf.cleanup();
  return out;
}
