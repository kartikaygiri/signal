import "server-only";
import { unstable_cache } from "next/cache";
import { digest } from "./digest.ts";
import { reread, withPdf } from "./reread.ts";
import { fetchPdf, pagesOf } from "./pdf.ts";
import type { Digest, Filing, Snapshot } from "./types.ts";

/* About one company filing in twelve says only "please find enclosed", and most order notices leave out the value.
   Signal opens those PDFs and reads what the letter says.
   Each document is read once and remembered; what doesn't fit in the time allowed is picked up on the next refresh. */
const TIME = 12_000, AT_ONCE = 6, MOST = 120;

/* Raise the number in the name below whenever the sorting rules change, or remembered answers keep their old group. */
const open = unstable_cache(async (id: string): Promise<Pick<Digest, "subject" | "kind" | "amount" | "scanned">> => {
  const data = await fetchPdf(id);
  if (!data) throw new Error("No document");
  const { subject, kind, amount, scanned } = digest(id, await pagesOf(data));
  return { ...(subject && { subject }), ...(kind && { kind }), ...(amount && { amount }), scanned };
}, ["opened-9"], { revalidate: 60 * 60 * 24 * 7 });

export async function openVague(s: Snapshot, time = TIME): Promise<Snapshot> {
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.SIGNAL_SAMPLE_JSON) return s;
  const vague = s.filings.filter((f) => f.link && (f.kind === "unsorted" || (f.kind === "order" && !f.amount))).slice(0, MOST), found = new Map<string, Filing>();
  const until = Date.now() + time;
  let next = 0;
  const worker = async () => {
    while (next < vague.length && Date.now() < until) {
      const f = vague[next++];
      const d = await Promise.race([open(f.id), new Promise<null>((r) => setTimeout(r, Math.max(0, until - Date.now()), null))]).catch(() => null);
      const now = d && withPdf(f, d);
      if (now) found.set(f.id, now);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return found.size ? { ...s, filings: reread(s.filings, found) } : s;
}
