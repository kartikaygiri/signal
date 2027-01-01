import { clock } from "@/lib/say";
import { KINDS } from "@/lib/kinds";
import type { Filing, Sensex as Index } from "@/lib/types";

export const Tag = ({ kind }: { kind: Filing["kind"] }) => <span className={`tag ${kind}`}>{KINDS[kind].name}</span>;
export const says = (f: Filing) => (f.kind === "unsorted" ? (f.text ? `Says only “${f.text.replace(/\.$/, "")}”` : "No description given") : f.text);
export const Sensex = ({ s }: { s: Index }) => <span>SENSEX {s.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })} <b className={s.change < 0 ? "down" : "up"}>{s.change < 0 ? "−" : "+"}{Math.abs(s.percent).toFixed(2)}%</b></span>;

/** Says how fresh the page is, and says so plainly when it isn't. */
export const Live = ({ at, day, missed, late, checking }: { at: number; day: string; missed: boolean; late: boolean; checking: boolean }) => (
  <span className={`live${checking ? " wait" : missed || late ? " off" : ""}`}><i aria-hidden="true" />{checking ? "Checking BSE's feed" : missed ? `Not updating. Last read at ${clock(at)}` : late ? `BSE's feed has not moved since ${clock(at)}` : `Live. BSE's feed at ${clock(at)}`}<span className="sr"> on {day}</span></span>
);
