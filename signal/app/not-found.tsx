import Link from "next/link";
export default function NotFound() {
  return <section className="empty"><h1>There&apos;s nothing here</h1><p>That page doesn&apos;t exist, or the company hasn&apos;t filed anything Signal has kept. <Link href="/">Go to the desk</Link></p></section>;
}
