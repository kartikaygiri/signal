export type Kind =
  | "trouble" | "order" | "payout" | "deal" | "results" | "date" | "raise"
  | "stake" | "rating" | "people" | "price" | "business" | "other" | "unsorted" | "routine";

export type Filing = {
  id: string;
  /** BSE's six-digit company code */
  code: string;
  company: string;
  kind: Kind;
  text: string;
  /** Money figure written in the filing's one-line description, if there is one */
  amount?: string;
  /** Date of the board meeting it announces, as yyyy-mm-dd */
  meets?: string;
  /** Minutes after midnight, Indian time */
  at: number;
  link?: string;
  /** Other filings from the same company about the same thing today */
  also?: { at: number; link?: string }[];
  /** BSE ticker and sector, when the company is in the open list Signal ships with */
  ticker?: string;
  sector?: string;
  size?: 1 | 2 | 3;
  /** The description said nothing, so the text and group come from the PDF itself */
  opened?: true;
};

/** A filing kept from an earlier day carries its date. */
export type Dated = Filing & { day: string };

export type Sensex = { value: number; change: number; percent: number };

export type Snapshot = {
  /** yyyy-mm-dd of the filings */
  day: string;
  /** Minutes after midnight when BSE last wrote the feed */
  readAt: number;
  /** Every notice in the feed, funds and bonds included */
  total: number;
  /** Notices from listed companies only, before repeats are folded together */
  fromCompanies: number;
  filings: Filing[];
  sensex: Sensex | null;
};

/** What Signal can say about a filing from its PDF alone, without AI. */
export type Digest = {
  id: string;
  pages: number;
  /** No text in the PDF: it is a scan or a picture */
  scanned: boolean;
  subject?: string;
  /** Sentences from the document that carry a figure or a decision, in the document's own words */
  lines: { page: number; text: string }[];
  /** The group the PDF points to, for filings whose description said nothing */
  kind?: Kind;
  /** What the order is worth, when the filing reports one */
  amount?: string;
};
