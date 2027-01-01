import { test } from "node:test";
import assert from "node:assert/strict";
import { clean, findAmount, sortFiling } from "../lib/sort.ts";
import { readAnnouncements, readSensex } from "../lib/feed.ts";

// Descriptions below follow the wording companies used in BSE's feed on 29 December 2026.
const cases: [string, string][] = [
  ["Intimation of receipt of export order for Supply of Defence Products of INR 3400 Crores.", "order"],
  ["Intimation of Receipt of Work Order.", "order"],
  ["Intimation of order received from Dy. Commissioner of State Tax under Section 73 of CGST/GGST Act 2017", "trouble"],
  ["Announcement under Regulation -30 of SEBI LODR- Receipt of order passed by High Court of Bombay.", "trouble"],
  ["Receipt of provisional attachment order by Directorate of Enforcement under PMLA, 2002.", "trouble"],
  ["Receipt of interim order from the State Pollution Control Board", "trouble"],
  ["Receipt of purchase order. Details are in the attachment.", "order"],
  ["Intimation of default in repayment of EMI", "trouble"],
  ["The Board has approved the closure / discontinuation of Company''s Solvent Extraction Process Operations.", "trouble"],
  ["Submission of Public Announcement regarding Buyback of Equity Shares", "payout"],
  ["Copy of Newspaper Publication of Public Announcement for Buy Back of Equity shares of the Company.", "routine"],
  ["Please find enclosed daily report with respect to the equity shares bought back by the Company", "routine"],
  ["Closure of Trading Window", "routine"],
  ["Trding window for dealing in the securities shall remain closed", "routine"],
  ["Scrutinizer''s Report along with Voting Results", "routine"],
  ["Schedule of Analyst/Investor Meet is attached herewith", "routine"],
  ["Update on acquisition by wholly owned subsidiary.", "deal"],
  ["Allotment of NCDs", "raise"],
  ["Allotment of ESOP/ESPS", "routine"],
  ["Resignation of Mr. A as Non-executive Independent Director", "people"],
  ["Resignation of M/s. A & Co from the position of Internal Auditor of the Company.", "routine"],
  ["Regulation 30 - Revision of Credit Ratings by ICRA", "rating"],
  ["Clarification on Price Movement", "price"],
  ["Press Release - The Company bags Order to supply 100 MT of BD Palmolein", "order"],
  ["Daily Buyback Report.", "routine"],
  ["Demand Order", "trouble"],
  ["GST Order - Demands dropped", "business"],
  ["Proposed meeting with analyst/investor schedule on January 5, 2027.", "routine"],
  ["ANVISA Approval of Additional API''s", "business"],
  ["Update on Time Out Market Delhi", "other"],
  ["Outcome of Board Meeting held on 29.12.2026", "unsorted"],
  ["As attached", "unsorted"],
  ["Disclosure under Regulation 30 of SEBI (LODR) Regulations, 2015", "unsorted"],
  ["", "unsorted"],
];
for (const [text, kind] of cases) test(`${kind}: ${text.slice(0, 60) || "(blank)"}`, () => assert.equal(sortFiling(text).kind, kind));

test("a company's own name isn't a detail", () => assert.equal(sortFiling("RBL Bank Limited informs the exchange about intimation under Regulation 30 of SEBI Listing Regulations.", "RBL Bank Ltd").kind, "unsorted"));
test("board meetings carry their date", () => {
  const r = sortFiling("JSW Steel Ltdhas informed BSE that the meeting of the Board of Directors of the Company is scheduled on 29/01/2027 ,inter alia, to consider and approve the Un-Audited Financial Results");
  assert.deepEqual(r, { kind: "date", meets: "2027-01-29", text: "Board meets on 29 Jan 2027 to approve results" });
});
test("stake reports name the holder", () => {
  const r = sortFiling("The Exchange has received the disclosure under Regulation 29(2) of SEBI (Substantial Acquisition of Shares & Takeovers) Regulations, 2011 for Deutsche Bank AG");
  assert.deepEqual(r, { kind: "stake", text: "Deutsche Bank AG reported a change in holding" });
});
test("amounts are written one way", () => {
  assert.equal(findAmount("secures Rs. 532 crore order"), "₹532 crore");
  assert.equal(findAmount("of INR 3400 Crores."), "₹3,400 crore");
  assert.equal(findAmount("face value of Rs. 10/- each"), undefined);
});
test("trimming never leaves a fragment", () => {
  assert.equal(clean("We are hereby submitting the unaudited financial results of the company"), "Unaudited financial results of the company");
  assert.equal(clean("Attached herewith intimation under Regulation 30 of SEBI (LODR) Regulations, 2015. Kindly Acknowledge receipt."), "Attached herewith intimation under Regulation 30 of SEBI (LODR) Regulations, 2015. Kindly Acknowledge receipt.");
});

const item = (code: string, title: string, text: string, time: string, link = "https://www.bseindia.com/xml-data/corpfiling/AttachLive/a.pdf") =>
  `<item><title>${title} (${code})</title><link>${link}</link><scripcode>${code}</scripcode><description>${text}</description><pubDate>29-Dec-2026 ${time}</pubDate></item>`;
const feed = (...items: string[]) => `<rss><channel><lastBuildDate>Tue, 29 Dec 2026 16:29:40 GMT</lastBuildDate>${items.join("")}</channel></rss>`;

test("reads the feed, skips funds and folds repeats", () => {
  const s = readAnnouncements(feed(
    item("500402", "SPML Infra Ltd", "SPML Infra Limited secures Rs. 532 crore order", "10:23:00"),
    item("500402", "SPML Infra Ltd", "SPML Infra Limited secures Rs. 532 Crore Order", "08:05:00"),
    item("901234", "Some FMP Series 5", "MF NAV as on 28-12-2026", "10:00:00"),
    item("541313", "ICICI Prudential BSE 500 ETF", "MF NAV as on 28-12-2026", "10:00:00"),
    item("500001", "Smith &amp; Sons Ltd-$", "Allotment of NCDs", "09:00:00", "javascript:alert(1)"),
  ));
  assert.equal(s.day, "2026-12-29");
  assert.equal(s.readAt, 16 * 60 + 29);
  assert.equal(s.total, 5);
  assert.equal(s.fromCompanies, 3);
  assert.equal(s.filings.length, 2);
  assert.equal(s.filings[0].also?.length, 1);
  assert.equal(s.filings[0].id, "a.pdf");
  assert.equal(s.filings[1].company, "Smith & Sons Ltd");
  assert.equal(s.filings[1].link, undefined);
});
test("an empty feed is not an error", () => assert.equal(readAnnouncements(feed()).filings.length, 0));
test("reads the SENSEX line", () =>
  assert.deepEqual(readSensex("<rss><channel><title>SENSEX view</title><item><title>SENSEX : 82181.98 * -337.10 (-0.41 %)</title></item></channel></rss>"), { value: 82181.98, change: -337.1, percent: -0.41 }));
