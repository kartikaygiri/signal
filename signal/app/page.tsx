import Desk from "@/components/Desk";
import { getHistory, together } from "@/lib/history";
import { indiaNow } from "@/lib/market";
import { getSnapshot } from "@/lib/snapshot";

export const revalidate = 300;

export default async function Page() {
  const [snap, past] = await Promise.all([getSnapshot(), getHistory()]);
  const today = indiaNow().day, all = together(snap?.day ?? today, snap?.filings ?? [], past.filings), had = new Set<string>();
  const coming = all.filter((f) => f.kind === "date" && f.meets && f.meets >= today && !had.has(f.code) && had.add(f.code))
    .sort((a, b) => a.meets!.localeCompare(b.meets!) || (b.size ?? 0) - (a.size ?? 0)).slice(0, 7);
  return <Desk first={snap} coming={coming} days={new Set(all.map((f) => f.day)).size} />;
}
