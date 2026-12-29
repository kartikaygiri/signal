import Link from "next/link";
import { KINDS } from "@/lib/kinds";
import { clock } from "@/lib/say";
import type { Filing } from "@/lib/types";

const vague = (f: Filing) => (f.text ? <>The company wrote only <q>{f.text.replace(/\.$/, "")}</q></> : <>The company left the description blank</>);

export default function Row({ f, fresh, starred, onStar, linkCompany = true }: {
  f: Filing; fresh?: boolean; starred?: boolean; onStar?: (code: string) => void; linkCompany?: boolean;
}) {
  return (
    <li className={`row ${f.kind}`}>
      <time>{clock(f.at)}{fresh && <span className="fresh">New</span>}</time>
      <div className="what">
        <p className="who">
          {linkCompany ? <Link href={`/company/${f.code}`} prefetch={false}>{f.company}</Link> : f.company}
          {onStar && (
            <button type="button" className="star" aria-pressed={!!starred} onClick={() => onStar(f.code)} aria-label={`${starred ? "Stop following" : "Follow"} ${f.company}`}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z" /></svg>
            </button>
          )}
        </p>
        <p className="says">{f.kind === "unsorted" ? vague(f) : f.text}</p>
        <p className="src">
          {f.link ? <a href={f.link} target="_blank" rel="noopener noreferrer">Read the filing<span className="sr"> from {f.company}</span></a> : "No document attached"}
          {f.also && f.also.slice(0, 3).map((a, i) => a.link && <a key={i} href={a.link} target="_blank" rel="noopener noreferrer">also {clock(a.at)}</a>)}
          {f.also && f.also.length > 3 && <span>and {f.also.length - 3} more</span>}
        </p>
      </div>
      {f.amount && <p className="amount">{f.amount}</p>}
      <span className="stamp" title={KINDS[f.kind].means}>{KINDS[f.kind].name}</span>
    </li>
  );
}
