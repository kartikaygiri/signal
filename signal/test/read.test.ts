import { test } from "node:test";
import assert from "node:assert/strict";
import { digest, findOrderValue, fixLetters, mend, findSubject, keyLines } from "../lib/digest.ts";
import { checkAnswer, checkBrief, checkReading, isBacked, pageOf } from "../lib/insight.ts";
import { byName, byTicker, plain } from "../lib/listing.ts";
import { isLate, session } from "../lib/market.ts";
import { inCrore, sayCrore } from "../lib/money.ts";
import { findAmount, sortFiling } from "../lib/sort.ts";
import { reread, withPdf } from "../lib/reread.ts";
import type { Filing } from "../lib/types.ts";

const item = (id: string, more: Partial<Filing>): Filing => ({ id, code: "500001", company: "ABC Ltd", kind: "order", text: "Receipt of Order", at: 600, link: "x", ...more });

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

test("an order's value comes from the form, in lakh and crore", () => {
  assert.equal(findOrderValue(["We won an order.\n\n7. Broad consideration or size of the\norder(s) contract(s)\nEstimated Contract Value – INR\n7,63,09,876/-(Rupees Seven Crore)\n8. Whether the promoter"]), "₹7.63 crore");
  assert.equal(findOrderValue(["The Company has received a purchase order from ABC worth Rs. 45,00,000/- plus taxes."]), "₹45 lakh");
  assert.equal(findOrderValue(["Our order book stands at Rs. 5,000 crore after this order worth the wait."]), undefined);
  assert.equal(findOrderValue(["The tax order raises a demand and the value is Rs. 12 crore."]), undefined);
});
test("two contracts show a total only when the letter states it", () => {
  const form = "Receipt of two projects.\n\n7 Broad consideration or size of\nthe order(s) / contract(s)\nAccepted Price is Rs.1130.31\nCrore\n\nAccepted Price is Rs.1,628 Crore\n8 Whether the promoter";
  assert.equal(findOrderValue(["The accepted price for the projects is Rs.2,758.31 Crore, incl. GST.\n\n" + form]), "₹2,758.31 crore");
  assert.equal(findOrderValue([form]), undefined);
});
test("tax letters go to Trouble, unless the demand was dropped", () => {
  assert.equal(sent("Sub: Disclosure under Regulation 30\n\nThe Assistant Commissioner, New Delhi, vide Order dated 28th December 2026, has\nimposed a penalty of Rs. 12,83,407 under the Goods and Services Tax Act.").kind, "trouble");
  assert.equal(sent("Sub: Disclosure under Regulation 30\n\nThe Assistant Commissioner, Mumbai, vide order dated December 28, 2026, has dropped the entire tax demand of ₹173,08,68,535.").kind, "business");
});
test("a stray dash is not taken for the news", () => assert.match(sent("Sub: Disclosure under Regulation 30\n\n-\n\nWe wish to inform that Mr. A Kumar (DIN: 10849115), has resigned from the position of Director of the Company.").subject!, /^Mr\. A Kumar, has resigned/));
test("joined letters under odd codes are repaired", () => assert.equal(fixLetters("seƩlement of LiƟgaƟon, signiϐicant oﬃce"), "settlement of Litigation, significant office"));
test("a scan with one word to a line still gives its subject", () => {
  const words = "Dear Sir / Madam, SUB : INTIMATION OF CLOSURE OF TRADING WINDOW. REG : SCRIP CODE:520081; This is to inform you that in terms of the Company's Code of Conduct the Trading Window for dealing in the securities of the Company shall remain closed for all designated persons from January 01, 2027 till the end of 48 hours after results.";
  const d = digest("x", [mend(words.split(" ").join("\n\n"))]);
  assert.equal(d.kind, "routine"); assert.match(d.subject!, /CLOSURE OF TRADING WINDOW/);
  assert.equal(mend(letter), letter);
});
test("words that only look like trouble don't make a filing trouble", () => {
  const kind = (t: string) => sortFiling(t, "ABC Ltd").kind;
  assert.equal(kind("Received export order from North America amounted to USD 10.35 million (INR 96.96 crores) and domestic order amounted to Rs. 54.85 crores (including GST)"), "order");
  assert.equal(kind("Mr. A Kumar has resigned as Chairman and Non Executive Director of the Company with effect from Closure of Business hours of December 29, 2026"), "people");
  assert.equal(kind("Disclosure w.r.t. Order passed by GST Authority"), "trouble");
  assert.equal(kind("Closure of one manufacturing unit of the Company"), "trouble");
  assert.equal(kind("Press Release."), "unsorted"); assert.equal(kind("Press release on a new plant in Pune"), "business");
});
test("small words that change the group", () => {
  const kind = (t: string) => sortFiling(t, "ABC Ltd").kind;
  assert.equal(kind("Appointment of Registrar to an Issue and Share Transfer Agent of the Company"), "routine");
  assert.equal(kind("Drop off of proceedings under section 73 of GST Act"), "business");
  assert.equal(kind("Announcement under Regulation 30 Part A - Clause 20 - SEBI Administrative Warning"), "trouble");
  assert.equal(kind("Purchase of immovable property from Promoter/Promoter Group and Non-Promoters."), "deal");
  assert.equal(kind("Mr. X, SMP of the Company will be superannauated from the service of the company"), "people");
  assert.equal(kind("Purchase of 5,000 equity shares by promoter"), "stake");
});
test("a press release and a board outcome are named by what they say", () => {
  const release = digest("x", ["Security Code: 532508\n\nSub.: Press Release\n\nDear Sir(s),\n\nWe are enclosing herewith a copy of Press Release being issued by the Company today.", "Press Release\n\n\n1 | P a g e\n\n\nABC supplies material to the first stainless steel foot overbridge\n\n\n• ABC was the sole supplier."]);
  assert.equal(release.subject, "ABC supplies material to the first stainless steel foot overbridge");
  const board = sent("Sub: Outcome of the Board Meeting\n\nThe Board of Directors of the Company, at its meeting held on December 29, 2026, inter\nalia, considered and approved the following\n\n1. Appointment of Mr. D Kumar (DIN: - 00133410.) as non-executive director of the company with effect from December 29, 2026.\n\n2. Closure of a unit.");
  assert.match(board.subject!, /^Appointment of Mr\. D Kumar as non-executive director/); assert.equal(board.kind, "people");
});
test("pledge notices are about holdings, not deals", () => assert.deepEqual(sortFiling("Exchange has received Disclosure under Regulation 31(1) and 31(2) of SEBI (Substantial Acquisition of Shares & Takeovers) Regulations, 2011 on December 30, 2026 for A Kumar"), { kind: "stake", text: "A Kumar reported a change in pledged shares" }));
test("two order values in one notice aren't cut down to the first", () => {
  assert.equal(findAmount("export order of INR 96.96 crores and domestic order of Rs. 54.85 crores", true), undefined);
  assert.equal(findAmount("order worth Rs. 532 crore", true), "₹532 crore");
});
test("a figure in the wrong size is refused, a rounded one is fine", () => {
  assert.ok(!isBacked("The order is worth ₹12 crore.", "an order worth Rs. 12 lakh"));
  assert.ok(isBacked("The order is worth ₹7.63 crore.", "Contract Value INR 7,63,09,876/-"));
  assert.ok(isBacked("The penalty is ₹12.18 lakh.", "aggregate to Rs. 12,18,278, with no interest"));
  assert.ok(!isBacked("It starts on the 25th.", "with effect from January 1, 2027"));
  assert.ok(!isBacked("The rating was downgraded.", "ICRA has upgraded the long-term rating"));
});
test("a notice with two orders doesn't show one amount", () => {
  const two = item("a", { text: "Received export order (INR 96.96 crores) and domestic order of Rs. 54.85 crores" });
  assert.equal(withPdf(two, { subject: "Receipt of orders", kind: "order", amount: "₹96.96 crore" }), null);
});
test("a silent feed is noticed during the working day only", () => {
  const now = { day: "2026-12-30", min: 800, weekend: false };
  assert.ok(isLate("2026-12-30", 770, now)); assert.ok(!isLate("2026-12-30", 790, now));
  assert.ok(!isLate("2026-12-30", 1100, { ...now, min: 1380 })); assert.ok(!isLate("2026-12-29", 1100, now)); assert.ok(!isLate("2026-12-30", 100, { ...now, weekend: true }));
});
test("the company list knows the large companies and their order", () => {
  for (const n of ["Mahindra & Mahindra Ltd", "Bajaj Housing Finance Ltd", "ITC Hotels Ltd", "Meesho Ltd", "Reliance Industries Ltd", "Siemens Energy India Ltd"]) assert.ok((byName(n)?.size ?? 0) >= 2, n);
  assert.equal(byName("Mahindra & Mahindra Ltd")!.ticker, "M&M"); assert.equal(byTicker("RELIANCE")!.size, 3);
});
test("an order that is really a tax demand moves to Trouble", () => {
  assert.equal(withPdf(item("a", {}), { subject: "GST demand order received", kind: "trouble" })!.kind, "trouble");
  assert.equal(withPdf(item("a", {}), { subject: "Receipt of order", kind: "order", amount: "₹7.63 crore" })!.amount, "₹7.63 crore");
  assert.equal(withPdf(item("a", {}), { subject: "Receipt of order", kind: "order" }), null);
});
test("one order told twice is counted once", () => {
  const twice = [item("new", { kind: "unsorted" }), item("old", { amount: "₹110 crore" }), item("else", { code: "2", amount: "₹5 crore" })];
  const out = reread(twice, new Map([["new", item("new", { opened: true, amount: "₹110 crore" })]]));
  assert.deepEqual(out.map((f) => f.id), ["new", "else"]); assert.equal(out[0].also!.length, 1);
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
