import type { Kind } from "./types.ts";

/** Tidies the text companies type into BSE's form. */
export function clean(raw: string): string {
  let t = raw
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/''/g, "'")
    .replace(/\b(Ltd|Limited)has informed/g, "$1 has informed")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/\s*[-–]\s*reg\.?$/i, "");
  const before = t;
  const cuts = [
    /^dear sir\s*\/?\s*ma'?a?da?'?a?m,?\s*/i,
    /^.{3,90}? (limited|ltd|reit|trust)\.? has informed (the )?(stock )?(exchange|bse) (regarding|about|that)\s*/i,
    /^.{3,90}? (limited|ltd)\.? informs the exchange (regarding|about|that)\s*/i,
    /^((intimation|disclosure|announcement|information|submission)\s*(of information\s*)?)?(under|pursuant to|in terms of|further to)?\s*(the\s*)?(provisions of\s*)?reg(ulation)?s?\.?\s*-?\s*\d+[\w()&, ]{0,40}?(read with .{0,80}?)?(of\s*)?(the\s*)?(sebi|securities).{0,120}?regulatr?ions?,?\s*(20\d\d)?( as amended( from time to time)?)?\s*[,:;.\-–]*\s*/i,
    /^(we )?(hereby |wish to |would like to |are )*(inform(ing)?|submit(ting)?|enclos(e|ing))\b( you)?( herewith)?( that)?,?\s*/i,
    /^(this is to inform( you)? that|(please|kindly) find (attached|enclosed)( herewith)?|(enclosed|attached) herewith)( is| are)?\s*/i,
    /^press release dated .{6,30}?titled\s*["']?/i,
    /^(intimation|submission|disclosure)( of intimation)? (of|for|regarding|pertaining to|with respect to)\s+/i,
    /^(regarding|the|a|and)\s+(?=\S)/i,
    /^in continuation (to|of) .{5,120}?,\s*/i,
  ];
  for (let i = 0; i < 2; i++) for (const c of cuts) t = t.replace(c, "");
  t = t.replace(/["']+\.?$/, (q) => (/["'].*["']\.?$/.test(t) ? q : ""));
  // If the trimming ate too much or left a fragment, keep the company's own words.
  if (t.replace(/[^a-z]/gi, "").length < 10 || /^[^a-z"'₹]/i.test(t) || /acknowledge receipt/i.test(t)) t = before;
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length > 230) t = t.slice(0, 230).replace(/\s+\S*$/, "") + "…";
  return t;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const sayDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/** Finds "Rs. 532 crore" or "INR 3400 Crores" and writes it one way. */
/** How many different rupee amounts a description gives. */
export const amounts = (t: string) => new Set([...t.matchAll(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d+)?)\s*(?:\/-\s*)?(?:cr|la[kc]|million|billion)/gi)].map((x) => x[1])).size;
export function findAmount(t: string, only = false): string | undefined {
  // Two orders in one notice: showing the first amount would understate it.
  if (only && amounts(t) > 1) return;
  const m = t.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d+)?)\s*(?:\/-\s*)?(crores?|crs?\.?|lakhs?|lacs?|million|billion)\b/i);
  if (!m) return;
  const n = Number(m[1].replace(/,/g, ""));
  if (!n) return;
  const u = m[2].toLowerCase();
  const unit = u.startsWith("cr") ? "crore" : u.startsWith("la") ? "lakh" : u;
  return `₹${n.toLocaleString("en-IN")} ${unit}`;
}

const ROUTINE = [
  /trad?in?g\s*win\s?d|trding window|closure of (the )?window|window clos|48 hours/i,
  /newspaper|news paper|clippings?|advertisement/i,
  /(loss|lost|duplicate|misplaced).{0,30}(share )?certificates?/i,
  /scrut?i?ni[sz]er|voting results?|(result|outcome)s? of (the )?postal ballot|postal ballot|e-?voting/i,
  /special window|re-?lodge?ment|physical (shares|securities)|demateriali[sz]ation/i,
  /iepf|unclaimed (dividend|shares)/i,
  /esops?\b|esos\b|esps|employee stock option/i,
  /(analysts?|investors?)\s*(\/|and|or|&)?\s*(investors?|analysts?|institutional)?.{0,12}(meet|call|conference)|meeting with (the )?(analysts?|investors?)|earnings? (conference )?call|transcript|audio recording|investor meetin/i,
  /\b(agm|egm)\b|(annual|extra.?ordinary) general meeting/i,
  /\besg\b|ecovadis|sustainability (score|report)|brsr/i,
  /daily (buy\s*-?back )?report|daily buy\s*-?back/i,
  /certificate for payment of interest|payment of interest|compliance certificate|reg(ulation)?\.? 74/i,
  /re-?constitution of.{0,40}committee|internal auditor|secretarial auditor|cost auditor/i,
  /non-?applicability of regulation|(arranged|schedul\w+|hold\w*) .{0,20}conference call/i,
  /registrar (and|&|to|cum)\b|share transfer agent|repayment of (cps?|commercial papers?)\b|investor relations? advis/i,
  /investor grievance|vanishing companies|watchoutinvestors|revamp of its website|annual report|call money/i,
];

const NOT_A_SALE = /gst|\btax|customs|excise|court|tribunal|nclt|nclat|sebi order|commissioner|adjudicat|appeal|penalt|section \d+|under .{0,20}\bact\b|litigation|enforcement|pmla|money.?launder|(attachment|freez\w+|interim|stay|restrain\w*|settlement|eviction) orders?\b|orders? (of|for) (attachment|seizure)|seizure|injunction|arbitra|competition commission|pollution control|\bcbi\b|police/i;

const FILLER = new Set(
  `jan january feb february mar march apr april may jun june july aug august sep sept september oct october nov november dec monday tuesday wednesday thursday friday saturday sunday
  informed informing ii iii iv reit trust held today morning evening pm concluded commenced a about above additional advise all also an and announcement annexure annexures appended are as at attach attached attachment attachments behalf being below board bse by captioned
  circular clarification company compliance copy correction december detailed details disclosure disclosures disclosure document documents dt dated date dear enclosed enclose enclosing exchange
  exchanges file filed filing find following for from further general given has have held herein herewith hereby in inform information informs intimation intimations is issue it its january
  pdf revised per considered approved inter alia directors business information kindly acknowledge receipt letter letters limited listing lodr ltd ms material maam madam meeting m matter no note notice obligations of on only or our outcome para part per pfa please pls pursuant read
  reference refer referred reg regarding regulation regulations regulatons relation requirement requirements respect s same schedule sebi securities board exchange india sir stock sub subject submission submitted submitting
  submit syndicate the their therein this to today under update updates us we which wish with you your act amended thereof time`.split(/\s+/));

/** True when a description has nothing left once the stock phrases and the company's own name are removed. */
export function saysNothing(raw: string, company = ""): boolean {
  const own = new Set(company.toLowerCase().match(/[a-z]+/g) ?? []);
  return !(raw.toLowerCase().match(/[a-z]+/g) ?? []).some((w) => w.length > 1 && !FILLER.has(w) && !own.has(w) && !/^encl/.test(w));
}

/** Puts a filing in one group, using only the words in its one-line description. First match wins. */
export function sortFiling(raw: string, company = ""): { kind: Kind; text: string; meets?: string } {
  const t = raw.replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim();
  const text = clean(raw);
  // "Including GST" describes a price, and "close of business hours" a time of day.
  const plainly = t.replace(/\(?\b(incl|excl|plus|with|inclusive|exclusive)[a-z.]*( of)?( applicable)? (gst|tax(es)?)\b\)?/gi, " ").replace(/clos(e|ure|ing) of (the )?business( hours)?/gi, " ");
  const is = (r: RegExp) => r.test(plainly);

  // Reports from people holding large stakes follow a fixed wording.
  const holder = t.match(/disclosure under regulation (29|10|31|7)\b.*?regulations?,? 2011 (?:on [a-z]+ \d{1,2}, \d{4} )?for (.+)$/i);
  if (holder) return { kind: "stake", text: `${holder[2].replace(/''/g, "'").trim()} reported a change in ${holder[1] === "31" ? "pledged shares" : "holding"}` };

  // So do notices of board meetings, which carry a date.
  const meet = t.match(/meeting of the board.{0,60}?scheduled on (\d\d)\/(\d\d)\/(\d{4})/i);
  if (meet) {
    const meets = `${meet[3]}-${meet[2]}-${meet[1]}`;
    const about = t.slice(meet.index! + meet[0].length);
    const day = sayDate(meets);
    if (/results?\b/i.test(about)) {
      const more = /dividend/i.test(about) ? " and consider a dividend" : "";
      return { kind: "date", meets, text: `Board meets on ${day} to approve results${more}` };
    }
    if (/buy\s*-?back|dividend|bonus|sub-?division|split/i.test(about)) return { kind: "payout", meets, text: `Board meets on ${day} to consider a payout to shareholders` };
    if (/debenture|fund|preferential|rights issue|warrants?|securities|bonds?/i.test(about)) return { kind: "raise", meets, text: `Board meets on ${day} to consider raising money` };
    return { kind: "date", meets, text: `Board meets on ${day}` };
  }
  if (is(/board meeting.{0,60}(cancel|postpone|re-?schedul|adjourn)/i)) return { kind: "date", text };

  if (is(/public announcement/i) && is(/buy\s*-?\s*back/i) && !is(/newspaper|clipping|advertisement/i)) return { kind: "payout", text };
  if (is(/equity shares of .{3,80}(are|is|shall be|will be) (listed|admitted)/i)) return { kind: "business", text: "Its shares start trading on BSE" };
  if (ROUTINE.some(is)) return { kind: "routine", text };
  if (is(/press release|media release/i) && saysNothing(t.replace(/(press|media) release/gi, ""), company)) return { kind: "unsorted", text };

  if (is(/drop(p(ed|ing))?( off)?( of)? (the )?(\w+ ){0,3}(proceedings|demand|penalt|show cause)|(demands?|penalt(y|ies)|proceedings|case) .{0,20}(dropped|set aside|quashed|withdrawn)|(dropp(ed|ing)|set aside|quash(ed|ing)) the .{0,40}(demand|penalt|proceedings|case)|\bnil demand/i)) return { kind: "business", text };
  if (is(/open offer|offer opening|letter of offer/i)) return { kind: "deal", text };
  if (is(/default|insolven|nclt|cirp|\bcoc\b|resolution professional|liquidat|list of creditors|fraud|cyber|penalt|\bfine\b|adjudication|demand (order|notice)|(tax|gst) demand|show cause|litigation|(closure|discontinuation|suspension|shut\s?down) .{0,80}(operation|plant|unit|business)|fire (at|in|incident)|company application no|administrative warning|warning letter|advisory letter/i)) return { kind: "trouble", text };
  if (is(/\border\b/i) && is(NOT_A_SALE)) return { kind: "trouble", text };
  if (is(/movement in (price|volume)|(price|volume) movement|significant movement|spurt in|sought clarification/i)) return { kind: "price", text };
  if (is(/re-?classification|promoter.{0,60}(sale|sell|purchase|acqui|pledge)|(sale|purchase|pledge) of (?!.{0,30}(property|land|building|asset)).{0,60}promoter|pledge|encumbrance|pit\)? regulations|regulation 7\(2\)|minimum public shareholding|mimimum public|receipt of disclosure from/i)) return { kind: "stake", text };
  if (is(/buy\s*-?\s*back|dividend|bonus (issue|shares)|sub-?division|stock split|record date/i)) return { kind: "payout", text };
  if (is(/(work|purchase|export|supply|repeat|new|advance)\s+orders?\b|\bbag(s|ged|ging)\b.{0,40}\b(orders?|contracts?|projects?)|letter of (award|intent|acceptance)|(secure|win|won|receive|receipt|award|worth)\w*.{0,60}\b(orders?|contracts?)\b|\borders?\b.{0,30}(worth|crore|received|from)|(receipt|award|secur|bag|win|won)\w* .{0,30}projects?\b/i)) return { kind: "order", text };
  if (is(/credit ratings?|\brating(s)?\b.{0,40}(icra|crisil|care|acuite|brickwork|india ratings|infomerics)|(icra|crisil|acuite|brickwork).{0,40}rating/i)) return { kind: "rating", text };
  if (is(/acqui(re|sition|ring)|merger|amalgamation|scheme of arrangement|joint venture|divest|slump sale|(sale|purchase|acquisition) of .{0,30}\b(land|property|building|assets?)\b|\b(investment (of|in|by)|invested)\b.{0,160}(subsidiary|equity|shares|capital)|sale of .{0,40}(stake|shares|undertaking|subsidiary|business)/i)) return { kind: "deal", text };
  if (is(/allotment|preferential|\bqip\b|qualified institution|rights issue|debentures?|\bncds?\b|warrants?|raising of funds|fund rais|availment of loan|corporate guarantee|commercial paper|in-?principle approval/i)) return { kind: "raise", text };
  if (is(/appoint|resign|cessation(?!.{0,30}(subsidiary|associate company))|superan\w*at|retire|demise|senior management|key managerial|nominee director|change in (director|management)/i)) return { kind: "people", text };
  if (is(/financial results?|(un)?audited results/i)) return { kind: "results", text };
  if (is(/commission|capacity|new plant|manufactur|launch|agreement|\bmou\b|memorandum|partner|association with|business association|incorporat|subsidiar|strik(e|ing).?off|press release|investors?'? presentation|patent|usfda|anvisa|\beu gmp\b|(regulatory|marketing|product|drug) approval|approval (of|for|from) |expansion|inaugurat|declared as winner|record|sets? up/i)) return { kind: "business", text };
  return { kind: saysNothing(t, company) ? "unsorted" : "other", text: t ? text : "" };
}
