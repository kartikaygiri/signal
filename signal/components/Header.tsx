"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [["/", "Filings"], ["/dates", "Results dates"], ["/prices", "Prices"]] as const;

export default function Header() {
  const here = usePathname();
  return (
    <header className="top">
      <Link href="/" className="mark">Signal</Link>
      <nav aria-label="Pages">
        {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={here === href ? "page" : undefined}>{name}</Link>)}
      </nav>
    </header>
  );
}
