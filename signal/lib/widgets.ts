export type Mode = "light" | "dark";
export type Widget = "advanced-chart" | "financials" | "symbol-info" | "symbol-profile" | "stock-heatmap" | "events" | "market-quotes";

/** TradingView writes & and - in a ticker as _ */
export const tvSymbol = (ticker: string) => `BSE:${ticker.replace(/[&-]/g, "_")}`;

/** TradingView's free widgets, opened straight in their own frame. No TradingView script ever runs inside Signal, so it can't see a visitor's AI key. */
export function widgetUrl(kind: Widget, config: Record<string, unknown>, mode: Mode) {
  const { symbol, ...rest } = config;
  const settings = { ...rest, ...(symbol ? { symbol } : {}), ...(kind === "advanced-chart" ? { theme: mode } : { colorTheme: mode }), isTransparent: kind !== "advanced-chart", width: "100%", height: "100%", utm_source: "signal" };
  const q = kind === "symbol-info" && symbol ? `&symbol=${encodeURIComponent(String(symbol))}` : "";
  return `https://www.tradingview-widget.com/embed-widget/${kind}/?locale=in${q}#${encodeURIComponent(JSON.stringify(settings))}`;
}
