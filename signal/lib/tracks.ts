import type { Kind } from "./types.ts";

/** Each tracker gathers one group of filings across every day Signal has kept. */
export const TRACKS: Record<string, { kind: Kind; title: string; code: string; find: string; money?: string }> = {
  orders: { kind: "order", title: "Orders won", code: "ORD", find: "contracts order book wins", money: "Orders with an amount in the filing add up to" },
  trouble: { kind: "trouble", title: "Trouble", code: "RISK", find: "default penalty tax court fire risk" },
  payouts: { kind: "payout", title: "Payouts", code: "PAY", find: "dividend buyback bonus split" },
  holders: { kind: "stake", title: "Big holders", code: "OWN", find: "stake promoter pledge shareholding insider" },
  deals: { kind: "deal", title: "Deals", code: "DEAL", find: "merger acquisition joint venture" },
  raising: { kind: "raise", title: "Raising money", code: "FUND", find: "debt qip preferential warrants loan bonds" },
  ratings: { kind: "rating", title: "Credit ratings", code: "RATE", find: "crisil icra care rating" },
  people: { kind: "people", title: "People", code: "PPL", find: "appointed resigned director ceo" },
};
