# Signal

Indian companies send the Bombay Stock Exchange thousands of notices a day, and most are paperwork. Signal reads all of them, sets the routine ones aside and says in plain words what the rest is about.

**[Open Signal](https://signal1-mu.vercel.app)**

![Signal's home page: 11,176 notices reached BSE today and 123 are worth a look, with a chart of the day](docs/home.png)

On 29 December 2026, BSE's feed held 11,176 notices by 4:29 pm. Signal picked out 123, including a ₹3,400 crore export order, a missed loan payment and three buybacks.

## What it does

- Reads BSE's public feed again every 5 minutes, along with the SENSEX.
- Sorts each company's filing into a group, such as Order won, Trouble, Payout, Deal or Results date, and explains what the group means.
- Folds repeat filings about the same thing into one line.
- Says so when a company's description gives nothing away. On that day 58 filings said little more than "as attached".
- Lets you search, and follow companies. The list of companies you follow stays in your browser.

![The list of filings, with each one's time, company, summary and group](docs/list.png)

## What it can't do

- **It sorts by keywords, not AI.** It reads the one-line description, not the PDF, so some filings land in the wrong group.
- **It only holds today's filings.** BSE's feed starts again each day and Signal has no database yet.
- **Prices aren't live.** The charts are TradingView's free widget, which shows BSE prices from the last close.
- **It isn't investment advice**, and it isn't connected to BSE.

## How it's built

| File | Job |
|---|---|
| [`lib/feed.ts`](signal/lib/feed.ts) | Turns BSE's feed into a list of company filings |
| [`lib/sort.ts`](signal/lib/sort.ts) | The sorting rules and the plain-words summaries |
| [`test/sort.test.ts`](signal/test/sort.test.ts) | Tests based on the wording companies really use |

Next.js and TypeScript, with no other service and no keys to set up.

```
cd signal
npm install
npm run dev
npm test
```

Built by [Kartikay Giri](https://www.linkedin.com/in/kartikay-giri-144663262) with Claude as the coding assistant. An earlier version ran on sample numbers. It's still in the commit history.
