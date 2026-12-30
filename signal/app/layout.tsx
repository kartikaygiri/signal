import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@/theme/signal.css";
import "./globals.css";
import Shell from "@/components/Shell";
import { aiOn } from "@/lib/ai";

const title = "Signal: Indian company filings, explained";
const description = "A free, open-source desk for the Indian market. It reads every notice sent to the Bombay Stock Exchange, sets the paperwork aside and says in plain words what the rest is about.";

export const metadata: Metadata = { metadataBase: new URL("https://signal1-mu.vercel.app"), title, description, openGraph: { title, description, type: "website" } };
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6cfbd" }, { media: "(prefers-color-scheme: dark)", color: "#110b16" }] };

// Sets day or night before the first paint, from the reader's last choice or their device.
const first = `try{var m=localStorage.getItem("signal.mode");document.documentElement.dataset.mode=m==="dark"||m==="light"?m:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: first }} /></head>
      <body><Shell shared={aiOn()}>{children}</Shell></body>
    </html>
  );
}
