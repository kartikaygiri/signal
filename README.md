# Signal

**A free, open-source desk for the Indian market.** It reads every notice sent to the Bombay Stock Exchange, sets the paperwork aside, and explains what the rest is about.

**[Open Signal](https://signal1-mu.vercel.app)**

![Signal's desk: the day's filings on the left, one filing opened in the middle, trackers on the right](docs/desk.png)

## The problem

Companies listed on BSE send in thousands of notices a day. On 29 December 2026 there were 11,606. Most are routine, the useful ones are buried, and many say only "please find enclosed". Professional terminals sort this out for a price. Signal does part of that job for nothing.

## What it does

- **The desk.** Today's filings, refreshed every five minutes, sorted into groups such as Order won, Trouble, Deal and Payout.
- **Opens the vague ones.** When a description says nothing, Signal opens the PDF, finds what the letter says and sorts it again. It also opens order notices that leave out the value, and reads the value from the form inside.
- **Shows the lines that matter.** For any filing you open, it picks out the sentences with a figure or a decision, in the company's own words, with the page number.
- **Explains with AI, if you want it.** Gemini can explain a filing, answer a question about it, or sum up the day. [How that is kept honest](#how-the-ai-is-kept-honest) is below.
- **Trackers.** Orders, trouble, payouts, big holders, deals, fund raising, credit ratings and people, across every day Signal has kept. Filter by sector and save as CSV.
- **Company pages.** Price chart, company figures and past filings for about 4,400 companies.
- **Market and calendar.** A map of the SENSEX, the rupee, commodities, coming board meetings and India's economic releases.
- **Quick to drive.** Press `/` to jump to any company or page, and `J` and `K` to move through filings. It has a day and a night look.

![The same desk at night](docs/night.png)

## How the AI is kept honest

- Every point must come with a quote, and Signal checks that the quote is really in the document. If it isn't, the point is dropped and you're told how many were.
- Every figure in a point must be inside its quote. A sentence that sounds like advice is dropped too.
- It uses your own free Gemini key. The key is kept in your browser and sent only to Google, never to Signal's server.
- TradingView's charts run in separate frames, and the site's security rules stop the page from talking to anyone but Signal and Google.

This catches made-up quotes and figures. It can't catch every misreading, so the quote is always shown next to the claim.

## What it can't do

- **It isn't a Bloomberg terminal.** There are no live tick prices, order books or news wires. Share prices come from TradingView's free widgets and can be delayed or from the last close.
- **BSE only.** NSE isn't in the free feeds Signal uses.
- **History starts on 29 December 2026.** Signal saves each day from then on, so trackers and the calendar fill up over time.
- **Sorting is by keywords.** Some filings land in the wrong group, and scanned PDFs can't be read.
- **Some companies have no chart**, because the open list of tickers doesn't include them.
- **It gives no advice, ratings or targets.** It isn't registered with SEBI or connected to BSE.

## How it's built

| File | Job |
|---|---|
| [`lib/feed.ts`](signal/lib/feed.ts), [`lib/sort.ts`](signal/lib/sort.ts) | Turn BSE's feed into filings and sort them |
| [`lib/opened.ts`](signal/lib/opened.ts), [`lib/digest.ts`](signal/lib/digest.ts) | Open PDFs and pick out the subject, key lines and order values |
| [`lib/insight.ts`](signal/lib/insight.ts) | Ask Gemini, then check every quote and figure |
| [`history/`](history) | One file a day, saved by [a nightly job](.github/workflows/keep-day.yml). There is no database |
| [`theme/signalTheme.ts`](signal/theme/signalTheme.ts) | The look, built on [Astryx](https://github.com/meta/astryx), Meta's open-source design system |

Next.js and TypeScript. There is nothing to sign up for and no key is needed to run it.

```
cd signal
npm install
npm run dev
npm test
```

If you run your own copy, change the address in `signal/lib/history.ts`, `signal/scripts/keep-day.mjs` and `.github/workflows/keep-day.yml` to your own.

## Credits

Filings and the SENSEX come from [BSE's public RSS feeds](https://www.bseindia.com/rss-feed). Charts and company figures are [TradingView](https://in.tradingview.com/) widgets. Tickers and sectors come from [FinanceDatabase](https://github.com/JerBouma/FinanceDatabase) by Jeroen Bouma, under the MIT licence.

Built by [Kartikay Giri](https://www.linkedin.com/in/kartikay-giri-144663262) with Claude as the coding assistant. [MIT licence](LICENSE), which covers the code, not the filings or market data.
