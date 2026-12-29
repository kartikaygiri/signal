"use client";
import { useEffect, useRef } from "react";

/** TradingView's free embeddable widget. It brings its own data, so Signal never handles prices. */
export default function Chart({ symbols, height = 560 }: { symbols: { s: string; d: string }[]; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(symbols);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const spot = document.createElement("div");
    spot.className = "tradingview-widget-container__widget";
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js";
    script.async = true;
    script.text = JSON.stringify({
      colorTheme: "light", dateRange: "12M", showChart: true, locale: "in", width: "100%", height: "100%",
      isTransparent: true, showSymbolLogo: true, showFloatingTooltip: true,
      plotLineColorGrowing: "#5836b8", plotLineColorFalling: "#5836b8", gridLineColor: "rgba(0,0,0,0)", scaleFontColor: "#6b4a42",
      belowLineFillColorGrowing: "rgba(88,54,184,0.10)", belowLineFillColorFalling: "rgba(88,54,184,0.10)",
      belowLineFillColorGrowingBottom: "rgba(88,54,184,0)", belowLineFillColorFallingBottom: "rgba(88,54,184,0)",
      symbolActiveColor: "rgba(88,54,184,0.10)", tabs: [{ title: "Companies", symbols: JSON.parse(key) }],
    });
    el.replaceChildren(spot, script);
    return () => el.replaceChildren();
  }, [key]);
  return (
    <div className="chart">
      {/* The widget rewrites the height of its own container, so the size is set on a wrapper. */}
      <div style={{ height }}><div className="tradingview-widget-container" ref={box} style={{ height: "100%" }} /></div>
      <p className="note"><a href="https://in.tradingview.com/" rel="noopener nofollow" target="_blank">Charts by TradingView</a>, using BSE prices from the last close, not live ones.</p>
    </div>
  );
}
