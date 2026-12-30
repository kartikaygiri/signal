/** Rupee amounts as Signal writes them ("₹3,400 crore") turned into crore, so they can be added and sorted. */
export function inCrore(amount?: string): number {
  const m = amount?.match(/^₹([\d,.]+) (crore|lakh|million|billion)$/);
  if (!m) return 0;
  return Number(m[1].replace(/,/g, "")) * { crore: 1, lakh: 0.01, million: 0.1, billion: 100 }[m[2] as "crore"];
}
export const sayCrore = (n: number) => (n <= 0 ? "" : n < 1 ? `₹${Math.round(n * 100).toLocaleString("en-IN")} lakh` : `₹${n.toLocaleString("en-IN", { maximumFractionDigits: n < 100 ? 1 : 0 })} crore`);
