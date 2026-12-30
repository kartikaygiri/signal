import type { Metadata } from "next";
import { Sensex } from "@/components/Bits";
import Widget, { Credit } from "@/components/Widget";
import { getSnapshot } from "@/lib/snapshot";
import { clock, shortDay } from "@/lib/say";

export const revalidate = 300;
export const metadata: Metadata = { title: "Market | Signal", description: "The SENSEX as a map, with the rupee and commodity prices." };
const q = (names: [string, string][]) => names.map(([name, displayName]) => ({ name, displayName }));

export default async function Page() {
  const snap = await getSnapshot();
  return (
    <div className="page market">
      <h1>Market</h1>
      {snap?.sensex && <p className="line"><Sensex s={snap.sensex} /><span>From BSE, {shortDay(snap.day)} at {clock(snap.readAt)}</span></p>}
      <div className="two">
        <section className="panel"><h2>The SENSEX by size and sector</h2><Widget kind="stock-heatmap" title="Map of SENSEX companies" height={620} config={{ dataSource: "SENSEX", grouping: "sector", blockSize: "market_cap_basic", blockColor: "change", hasTopBar: true, isDataSetEnabled: false, isZoomEnabled: true, hasSymbolTooltip: true, isMonoSize: false, symbolUrl: "" }} /><Credit>A bigger block is a bigger company. Green rose and red fell. Prices can be delayed.</Credit></section>
        <section className="panel"><h2>Rupee and commodities</h2><Widget kind="market-quotes" title="The rupee against other currencies, and commodity prices" height={620} config={{ showSymbolLogo: true, symbolsGroups: [
          { name: "One unit in rupees", symbols: q([["FX_IDC:USDINR", "US dollar"], ["FX_IDC:EURINR", "Euro"], ["FX_IDC:GBPINR", "British pound"], ["FX_IDC:JPYINR", "Japanese yen"], ["FX_IDC:AEDINR", "UAE dirham"]]) },
          { name: "Commodities in US dollars", symbols: q([["TVC:UKOIL", "Brent crude oil"], ["TVC:GOLD", "Gold"], ["TVC:SILVER", "Silver"], ["CAPITALCOM:COPPER", "Copper"], ["CAPITALCOM:NATURALGAS", "Natural gas"]]) },
        ] }} /><Credit /></section>
      </div>
    </div>
  );
}
