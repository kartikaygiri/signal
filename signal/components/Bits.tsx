import { KINDS } from "@/lib/kinds";
import type { Filing, Sensex as Index } from "@/lib/types";

export const Tag = ({ kind }: { kind: Filing["kind"] }) => <span className={`tag ${kind}`}>{KINDS[kind].name}</span>;
export const says = (f: Filing) => (f.kind === "unsorted" ? (f.text ? `Says only “${f.text.replace(/\.$/, "")}”` : "No description given") : f.text);
export const Sensex = ({ s }: { s: Index }) => <span>SENSEX {s.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })} <b className={s.change < 0 ? "down" : "up"}>{s.change < 0 ? "−" : "+"}{Math.abs(s.percent).toFixed(2)}%</b></span>;
