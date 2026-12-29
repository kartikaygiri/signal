import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Chart from "@/components/Chart";
import Row from "@/components/Row";
import { CHARTED } from "@/lib/companies";
import { getSnapshot } from "@/lib/snapshot";

export const revalidate = 300;
export const generateStaticParams = () => CHARTED.map((c) => ({ code: c.code }));

type Props = { params: Promise<{ code: string }> };

async function find(code: string) {
  if (!/^5\d{5}$/.test(code)) return null;
  const filings = (await getSnapshot())?.filings.filter((f) => f.code === code) ?? [];
  const charted = CHARTED.find((c) => c.code === code);
  return filings.length || charted ? { filings, charted, name: filings[0]?.company ?? charted!.name } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).code);
  return { title: c ? `${c.name} | Signal` : "Not found | Signal" };
}

export default async function Page({ params }: Props) {
  const { code } = await params;
  const c = await find(code);
  if (!c) notFound();
  return (
    <section className="plain">
      <p className="line"><Link href="/">All filings today</Link><span>BSE code {code}</span></p>
      <h1>{c.name}</h1>
      {c.charted && <Chart height={420} symbols={[{ s: `BSE:${c.charted.symbol}`, d: c.charted.name }]} />}
      <h2>Filed today</h2>
      {c.filings.length ? <ol className="rows">{c.filings.map((f) => <Row key={f.id} f={f} linkCompany={false} />)}</ol> : <p className="none">Nothing yet today.</p>}
      <p className="note">Signal only holds today&apos;s filings. Older ones are on <a href="https://www.bseindia.com/corporates/ann.html" target="_blank" rel="noopener noreferrer">BSE&apos;s announcements page</a>.</p>
    </section>
  );
}
