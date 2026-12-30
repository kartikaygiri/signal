import "server-only";
import { unstable_cache } from "next/cache";
import { digest } from "./digest.ts";
import { saysNothing } from "./sort.ts";
import { fetchPdf, pagesOf } from "./pdf.ts";
import type { Digest, Filing, Snapshot } from "./types.ts";

/* About one company filing in twelve says only "please find enclosed". Signal opens those PDFs and reads what the letter says.
   Each document is read once and remembered; what doesn't fit in the time allowed is picked up on the next refresh. */
const TIME = 12_000, AT_ONCE = 6, MOST = 120;

const open = unstable_cache(async (id: string): Promise<Pick<Digest, "subject" | "kind" | "scanned">> => {
  const data = await fetchPdf(id);
  if (!data) throw new Error("No document");
  const { subject, kind, scanned } = digest(id, await pagesOf(data));
  return { ...(subject && { subject }), ...(kind && { kind }), scanned };
}, ["opened-2"], { revalidate: 60 * 60 * 24 * 7 });

export async function openVague(s: Snapshot): Promise<Snapshot> {
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.SIGNAL_SAMPLE_JSON) return s;
  const vague = s.filings.filter((f) => f.kind === "unsorted" && f.link).slice(0, MOST), found = new Map<string, Filing>();
  const until = Date.now() + TIME;
  let next = 0;
  const worker = async () => {
    while (next < vague.length && Date.now() < until) {
      const f = vague[next++];
      const d = await Promise.race([open(f.id), new Promise<null>((r) => setTimeout(r, Math.max(0, until - Date.now()), null))]).catch(() => null);
      if (d?.subject && !saysNothing(d.subject, f.company)) found.set(f.id, { ...f, text: d.subject, kind: d.kind ?? "other", opened: true });
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return found.size ? { ...s, filings: s.filings.map((f) => found.get(f.id) ?? f) } : s;
}
