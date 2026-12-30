import type { Metadata } from "next";
import Widget, { Credit } from "@/components/Widget";

export const metadata: Metadata = { title: "Market | Signal", description: "The SENSEX as a map, with BSE indices, the rupee and large companies." };
const q = (names: [string, string][]) => names.map(([name, displayName]) => ({ name, displayName }));

export default function Page() {
  return (
    <div className="page market">
      <h1>Market</h1>
      <div className="two">
        <section className="panel"><h2>The SENSEX by size and sector</h2><Widget kind="stock-heatmap" title="Map of SENSEX companies" height={620} config={{ dataSource: "SENSEX", grouping: "sector", blockSize: "market_cap_basic", blockColor: "change", hasTopBar: true, isDataSetEnabled: false, isZoomEnabled: true, hasSymbolTooltip: true, isMonoSize: false, symbolUrl: "" }} /><Credit>A bigger block is a bigger company. Green rose today and red fell.</Credit></section>
        <section className="panel"><h2>Indices, rupee and large companies</h2><Widget kind="market-quotes" title="Indian indices, the rupee and large companies" height={620} config={{ showSymbolLogo: true, symbolsGroups: [
          { name: "Indices", symbols: q([["BSE:SENSEX", "SENSEX"], ["BSE:BANK", "BSE Bankex"], ["BSE:BSE500", "BSE 500"]]) },
          { name: "Currency and oil", symbols: q([["FX_IDC:USDINR", "US dollar in rupees"], ["FX_IDC:EURINR", "Euro in rupees"], ["TVC:UKOIL", "Brent crude oil"], ["TVC:GOLD", "Gold, in dollars"]]) },
          { name: "Large companies", symbols: q([["BSE:RELIANCE", "Reliance Industries"], ["BSE:HDFCBANK", "HDFC Bank"], ["BSE:TCS", "TCS"], ["BSE:BHARTIARTL", "Bharti Airtel"], ["BSE:ICICIBANK", "ICICI Bank"], ["BSE:SBIN", "State Bank of India"], ["BSE:INFY", "Infosys"], ["BSE:LT", "Larsen & Toubro"]]) },
        ] }} /><Credit>Share prices are from BSE and can be delayed or from the last close.</Credit></section>
      </div>
    </div>
  );
}
