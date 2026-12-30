import { test } from "node:test";
import assert from "node:assert/strict";
import { digest, findSubject, keyLines } from "../lib/digest.ts";
import { checkAnswer, checkBrief, checkReading, isBacked, pageOf } from "../lib/insight.ts";
import { byName, byTicker, plain } from "../lib/listing.ts";
import { session } from "../lib/market.ts";
import { inCrore, sayCrore } from "../lib/money.ts";
import type { Filing } from "../lib/types.ts";

// A made-up covering letter in the layout companies use.
const letter = `ABC/SEC/2026-27/88
December 29, 2026

To,
BSE Limited
Scrip Code: 500001

Sub: Intimation under Regulation 30 of SEBI (LODR) Regulations, 2015 - Receipt of work order worth
Rs. 214.50 crore from a State Government body

Dear Sir/Madam,

We wish to inform you that the Company has received a work order for Rs. 214.50 Crores for laying water pipelines in two districts. The work has to be completed within 24 months.
The order was awarded by a domestic entity and is not a related party transaction.
Registered Office: 1 Example Road, Pune. CIN: L00000MH1990PLC000000.
Kindly take the same on your record.
Yours faithfully,`;

test("finds a subject that runs over two lines and stops at the greeting", () => {
  const s = findSubject(letter)!;
  assert.match(s, /Receipt of work order worth Rs\. 214\.50 crore from a State Government body$/);
});
test("the digest gives the subject, the group and the lines with figures", () => {
  const d = digest("x", [letter]);
  assert.equal(d.kind, "order"); assert.equal(d.scanned, false);
  assert.ok(d.lines.some((l) => /214\.50 Crores/.test(l.text) && l.page === 1));
  assert.ok(!d.lines.some((l) => /CIN|Kindly/.test(l.text)));
});
test("key lines keep the document's own words", () => { for (const l of keyLines([letter])) assert.ok(letter.replace(/\s+/g, " ").includes(l.text)); });
test("a scan is reported as a scan", () => assert.deepEqual(digest("x", ["", " "]), { id: "x", pages: 2, scanned: true, lines: [] }));

// Shapes met in real BSE letters, shortened, with the names changed.
const sent = (t: string) => digest("x", [t + "\n\nThis page is padded so that it is not taken for a scan of a paper letter."]);
test("a subject that goes on after a gap is read to its end", () => {
  assert.equal(sent("Subject: Further Update on the Camera Project – Receipt\n\nof Letter of Intent (LOI) Worth Approximately ₹110 Crore\n\n\nRespected Sir,").subject, "Further Update on the Camera Project – Receipt of Letter of Intent (LOI) Worth Approximately ₹110 Crore");
  assert.equal(sent("Sub: Disclosure under Regulation 30 of SEBI (Listing Obligations and Disclosure Requirements)\n\nRegulations, 2015 – Change in role of Senior Management Personnel\n\n\nPursuant to").kind, "people");
});
test("when the subject says nothing, the letter itself is used", () => {
  const d = sent("Sub: Disclosure under Regulation 30 of the SEBI (Listing Obligations and Disclosure Requirements)\nRegulations, 2015\n\nDear Sir/ Madam,\n\nPursuant to Regulation 30 of the SEBI (LODR) Regulations, we wish to inform you that the Company has secured an order from a customer.\n\n\n7 broad commercial consideration or size of the\norder(s)/contract(s);\n\nApproximately Rs.116 Cr.\n\n\n8 Whether the promoter group");
  assert.equal(d.subject, "The Company has secured an order from a customer."); assert.equal(d.kind, "order");
  assert.ok(d.lines.some((l) => /Approximately Rs\.116 Cr\.$/.test(l.text)));
});
test("a reply about a news report is named by the report", () => {
  const d = sent("Sub: News Clarification\n\nWe refer to your letter / email dated December 29, 2026 seeking clarification on the news item -\n“ABC Bank cyber fraud: Rs. 3.63 crore siphoned off”.");
  assert.match(d.subject!, /news report: “ABC Bank cyber fraud/); assert.equal(d.kind, "trouble");
});
test("a tax officer's letter is named by what came in", () => assert.equal(sent("Sub: Intimation under Regulation 30\n\n2. Type of communication received GST demand order (Through email)\n\n3. Date of receipt").kind, "trouble"));
test("an address is not money, and Ltd. does not end a sentence", () => {
  assert.deepEqual(keyLines(["Phiroze Jeejeebhoy Towers, Dalal Street, Mumbai - 400001\n\nPhiroze Jeejeebhoy Towers, Exchange Plaza, Plot No. C/1, G Block"]), []);
  assert.match(keyLines(["We are pleased to inform that ABC Ratings Pvt. Ltd. has upgraded the rating of loans of ₹ 500 million."])[0].text, /^ABC Ratings Pvt\. Ltd\. has upgraded/);
});

const pages = ["Cover page of the filing with nothing on it.", letter];
test("a quote is found on its page even when spacing and dashes differ", () => {
  assert.equal(pageOf("has received a work order for Rs. 214.50 Crores for laying water pipe lines", pages), 2);
  assert.equal(pageOf("has received a purchase order for solar panels", pages), 0);
  assert.equal(pageOf("Rs.", pages), 0);
});
test("figures the document doesn't contain, and advice, are refused", () => {
  assert.ok(isBacked("The work takes 24 months and is worth ₹214.5 crore.", letter));
  assert.ok(!isBacked("The work takes 36 months.", letter));
  assert.ok(!isBacked("Investors should buy the shares.", letter));
});
test("an AI point without a real quote is dropped and counted", () => {
  const raw = JSON.stringify({ headline: "A ₹214.50 crore water pipeline order", points: [
    { says: "It has to finish the work in 24 months.", quote: "The work has to be completed within 24 months" },
    { says: "Profit will rise by 30%.", quote: "The work has to be completed within 24 months" },
    { says: "The customer is a railway.", quote: "awarded by Indian Railways to the Company" },
  ], unsaid: "The filing doesn't name the customer." });
  const r = checkReading("```json\n" + raw + "\n```", pages);
  assert.equal(r.points.length, 1); assert.equal(r.points[0].page, 2); assert.equal(r.dropped, 2);
  assert.equal(r.unsaid, "The filing doesn't name the customer.");
});
test("an answer needs a quote too", () => {
  assert.equal(checkAnswer(JSON.stringify({ found: true, answer: "Within 24 months.", quote: "The work has to be completed within 24 months" }), pages).page, 2);
  assert.equal(checkAnswer(JSON.stringify({ found: true, answer: "Yes, buy it.", quote: "" }), pages).quote, undefined);
});
test("the brief keeps only lines whose figures are in the filings they point to", () => {
  const f = [{ id: "a", company: "ABC Ltd", kind: "order", text: "Secures Rs. 532 crore order", code: "500001", at: 1 }, { id: "b", company: "XYZ Ltd", kind: "trouble", text: "Fire incident", code: "500002", at: 2 }] as Filing[];
  const b = checkBrief(JSON.stringify({ lines: [{ says: "ABC won an order worth ₹532 crore.", refs: [1] }, { says: "XYZ lost ₹90 crore in a fire.", refs: [2] }, { says: "Something else.", refs: [9] }] }), f);
  assert.deepEqual(b, { lines: [{ says: "ABC won an order worth ₹532 crore.", refs: ["a"] }], dropped: 2 });
});
test("unreadable AI output is an error, not a guess", () => assert.throws(() => checkReading("Sorry, no.", pages)));

test("company names meet across spellings", () => {
  assert.equal(plain("Procter & Gamble Hygiene and Health Care Ltd"), plain("Procter and Gamble Hygiene & Health Care Limited"));
  assert.equal(byName("Schaeffler India Ltd")?.ticker, "SCHAEFFLER");
  assert.equal(byTicker("infy")?.name, "Infosys Ltd");
  assert.equal(byName("No Such Company Ltd"), undefined);
});
test("amounts add up in crore", () => {
  assert.equal(inCrore("₹3,400 crore"), 3400); assert.equal(inCrore("₹50 lakh"), 0.5); assert.equal(inCrore("₹2 billion"), 200); assert.equal(inCrore(undefined), 0);
  assert.equal(sayCrore(3932), "₹3,932 crore"); assert.equal(sayCrore(0.5), "₹50 lakh"); assert.equal(sayCrore(0), "");
});
test("market hours", () => {
  assert.equal(session({ min: 600, weekend: false }), "Trading hours"); assert.equal(session({ min: 930, weekend: false }), "After hours"); assert.equal(session({ min: 600, weekend: true }), "Weekend");
});
