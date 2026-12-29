import Link from "next/link";

export default function NotFound() {
  return (
    <section className="plain">
      <h1>Nothing here</h1>
      <p className="sub">Signal only has pages for companies that filed something today, and a few large ones. <Link href="/">See today&apos;s filings</Link>.</p>
    </section>
  );
}
