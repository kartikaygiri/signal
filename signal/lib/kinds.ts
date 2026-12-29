import type { Kind } from "./types";

/** Every group a filing can land in: its name, and what it means in plain words. */
export const KINDS: Record<Kind, { name: string; means: string }> = {
  trouble: { name: "Trouble", means: "A missed payment, a penalty, a court or tax order, or something shut down." },
  order: { name: "Order won", means: "A customer has given the company new work." },
  payout: { name: "Payout", means: "A dividend, buyback, bonus or share split: something for shareholders." },
  deal: { name: "Deal", means: "Buying, selling or merging with another business." },
  results: { name: "Results", means: "The company's sales and profit for the last few months." },
  date: { name: "Results date", means: "The day the board will meet, usually to approve results." },
  raise: { name: "Raising money", means: "New shares, bonds or loans to bring in cash." },
  stake: { name: "Big holder", means: "Someone with a large holding has reported a change in it." },
  rating: { name: "Credit rating", means: "An agency's view on whether the company can repay its debt." },
  people: { name: "People", means: "A director or senior manager joining or leaving." },
  price: { name: "Price query", means: "BSE asked why the share price or volume moved, or the company replied." },
  business: { name: "Business news", means: "A new plant, product or partner, or a problem cleared up." },
  other: { name: "Other", means: "Something specific that doesn't fit the other groups." },
  unsorted: { name: "No details", means: "The company's one-line description doesn't say what the filing is about. Open the PDF to find out." },
  routine: { name: "Routine", means: "Paperwork every company files, such as insider trading closures and newspaper notices." },
};

export const ORDER: Kind[] = ["trouble", "order", "payout", "deal", "results", "date", "raise", "stake", "rating", "people", "price", "business", "other"];

export const isWorthALook = (k: Kind) => k !== "routine" && k !== "unsorted";
