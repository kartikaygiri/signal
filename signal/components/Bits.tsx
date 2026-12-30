import { KINDS } from "@/lib/kinds";
import type { Filing } from "@/lib/types";

export const Tag = ({ kind }: { kind: Filing["kind"] }) => <span className={`tag ${kind}`}>{KINDS[kind].name}</span>;
export const says = (f: Filing) => (f.kind === "unsorted" ? (f.text ? `Says only “${f.text.replace(/\.$/, "")}”` : "No description given") : f.text);
