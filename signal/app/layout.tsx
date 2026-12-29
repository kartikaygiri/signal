import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import Header from "@/components/Header";

const title = "Signal: today's BSE filings, without the noise";
const description = "Reads every notice Indian companies send to the Bombay Stock Exchange, sets the paperwork aside and says in plain words what the rest is about.";

export const metadata: Metadata = { title, description, openGraph: { title, description, type: "website" } };
export const viewport: Viewport = { themeColor: "#f9d8c7", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a className="skip" href="#main">Skip to the page</a>
        <Header />
        <main id="main">{children}</main>
        <footer>
          <p>
            Signal sorts filings by the words in their one-line descriptions, so it will sometimes put one in the wrong group. Read the filing itself before you act on it. This isn&apos;t investment advice, and Signal isn&apos;t connected to BSE.
          </p>
          <p>
            Filings and the SENSEX come from <a href="https://www.bseindia.com/rss-feed">BSE&apos;s public RSS feeds</a>. Built by <a href="https://www.linkedin.com/in/kartikay-giri-144663262">Kartikay Giri</a>. <a href="https://github.com/kartikaygiri/signal">See the code</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
