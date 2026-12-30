import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Company from "@/components/Company";
import { getHistory, together } from "@/lib/history";
import { byName, byTicker, plain } from "@/lib/listing";
import { getSnapshot } from "@/lib/snapshot";

export const revalidate = 300;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ code: string }> };

/** A company by its six-digit BSE code or its ticker. */
async function find(raw: string) {
  const key = decodeURIComponent(raw);
  if (!/^[\w&-]{1,20}$/.test(key)) return null;
  const [snap, past] = await Promise.all([getSnapshot(), getHistory()]);
  const all = together(snap?.day ?? "", snap?.filings ?? [], past.filings), listed = byTicker(key);
  const filings = all.filter((f) => f.code === key || (listed && plain(f.company) === plain(listed.name)));
  const c = listed ?? (filings[0] && byName(filings[0].company));
  if (!c && !filings.length) return null;
  return { name: filings[0]?.company ?? c!.name, code: filings[0]?.code, ticker: c?.ticker, sector: c?.sector, filings, days: new Set(all.map((f) => f.day)).size };
}
export async function generateMetadata({ params }: Props): Promise<Metadata> { const c = await find((await params).code); return { title: `${c?.name ?? "Not found"} | Signal` }; }
export default async function Page({ params }: Props) {
  const c = await find((await params).code);
  if (!c) notFound();
  return <Company {...c} />;
}
