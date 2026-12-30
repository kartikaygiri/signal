import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
/* The page may talk only to Signal and to Google's Gemini API, and may frame only TradingView. */
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self' data:",
  `connect-src 'self' https://generativelanguage.googleapis.com${dev ? " ws:" : ""}`, "frame-src https://www.tradingview-widget.com", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf"],
  headers: async () => [{ source: "/(.*)", headers: [{ key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] }],
  // Pages from earlier versions.
  redirects: async () => [
    ...["/dashboard", "/compare", "/pricing", "/login", "/signup"].map((source) => ({ source, destination: "/", permanent: false })),
    { source: "/earnings", destination: "/dates", permanent: false }, { source: "/prices", destination: "/market", permanent: false },
    { source: "/screener", destination: "/track/orders", permanent: false }, { source: "/track", destination: "/track/orders", permanent: false },
  ],
};
export default nextConfig;
