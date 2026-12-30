"use client";
import { useDesk } from "./Shell";
import { widgetUrl, type Widget as Kind } from "@/lib/widgets";

export default function Widget({ kind, config, title, height }: { kind: Kind; config: Record<string, unknown>; title: string; height?: number | string }) {
  const { mode, ready } = useDesk();
  // Drawn after the saved day or night choice is known, so the frame loads once.
  return (
    <div className="widget" style={height ? { height } : undefined}>
      {ready && <iframe key={mode} src={widgetUrl(kind, config, mode)} title={title} loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" />}
    </div>
  );
}
export const Credit = ({ children }: { children?: React.ReactNode }) => (
  <p className="credit">{children} <a href="https://in.tradingview.com/" target="_blank" rel="noopener nofollow">Data and charts by TradingView</a></p>
);
