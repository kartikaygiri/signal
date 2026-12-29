import type { Metadata } from "next";
import Chart from "@/components/Chart";
import { CHARTED } from "@/lib/companies";

export const metadata: Metadata = { title: "Prices | Signal", description: "The SENSEX and sixteen large Indian companies, charted by TradingView." };

export default function Page() {
  return (
    <section className="plain">
      <h1>Prices</h1>
      <p className="sub">The SENSEX and {CHARTED.length} large companies. Pick one to see its chart.</p>
      <Chart height={760} symbols={[{ s: "BSE:SENSEX", d: "SENSEX" }, ...CHARTED.map((c) => ({ s: `BSE:${c.symbol}`, d: c.name }))]} />
    </section>
  );
}
