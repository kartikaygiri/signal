/** BSE's normal session is 9:15 am to 3:30 pm, Monday to Friday. Exchange holidays aren't known here. */
export function indiaNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute), weekend: p.weekday === "Sat" || p.weekday === "Sun" };
}
export function session({ min, weekend }: { min: number; weekend: boolean }) {
  if (weekend) return "Weekend";
  if (min < 540) return "Before hours";
  if (min < 555) return "Pre-open";
  return min < 930 ? "Trading hours" : "After hours";
}
/** On a working day BSE writes its feed about every minute. A quarter of an hour of silence is worth telling the reader. */
export function isLate(day: string, readAt: number, now = indiaNow()) {
  return !now.weekend && now.day === day && now.min >= 540 && now.min <= 1200 && now.min - readAt > 15;
}
