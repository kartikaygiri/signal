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
};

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
