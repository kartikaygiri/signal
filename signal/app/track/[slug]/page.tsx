import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Track from "@/components/Track";
import { getHistory, together } from "@/lib/history";
import { getSnapshot } from "@/lib/snapshot";
import { TRACKS } from "@/lib/tracks";

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(TRACKS).map((slug) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: `${TRACKS[(await params).slug]?.title ?? "Trackers"} | Signal` }; }

export default async function Page({ params }: Props) {
  const { slug } = await params, t = TRACKS[slug];
  if (!t) notFound();
  const [snap, past] = await Promise.all([getSnapshot(), getHistory()]);
  const all = together(snap?.day ?? "", snap?.filings ?? [], past.filings);
  return <Track key={slug} slug={slug} filings={all.filter((f) => f.kind === t.kind)} days={[...new Set(all.map((f) => f.day))].filter(Boolean)} />;
}
