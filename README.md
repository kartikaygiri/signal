# Signal

A prototype of a research tool for Indian stocks: company pages, a screener, an earnings calendar and side-by-side comparison.

**[Open the demo](https://signal1-mu.vercel.app)**

![A company page in Signal, with a price chart and key numbers](docs/company.png)

> **It runs on sample data.** The prices, results and commentary are not live and may be wrong. Nothing here is investment advice.

## Why I built it

Indian companies publish their results as long PDFs. I wanted to see what it would look like if the key numbers sat on one page that you could compare across companies.

## What works and what doesn't

| Part | Status |
|---|---|
| Company pages, screener, comparison, earnings calendar | Working, on sample data |
| Scripts to fetch and read BSE filings ([`signal/scripts`](signal/scripts)) | Written, not connected to the site |
| Database ([`schema.sql`](signal/supabase/schema.sql)) | Designed, not connected |
| Chat about a company | Written, switched off in the demo |

## Run it

```
cd signal
npm install
npm run dev
```

Built with Next.js and TypeScript, by [Kartikay Giri](https://www.linkedin.com/in/kartikay-giri-144663262) using Claude as the coding assistant.
