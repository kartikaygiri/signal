import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages from the first version, which ran on sample numbers.
  redirects: async () => [
    ...["/dashboard", "/screener", "/compare", "/pricing", "/login", "/signup"].map((source) => ({ source, destination: "/", permanent: false })),
    { source: "/earnings", destination: "/dates", permanent: false },
    { source: "/company/:name([a-z]+)", destination: "/prices", permanent: false },
  ],
};

export default nextConfig;
