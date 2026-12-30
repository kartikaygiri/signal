import { aiOn, ask, known, sorry, textOf } from "@/lib/ai";
import { askFiling } from "@/lib/insight";
import { DOC } from "@/lib/pdf";

export const maxDuration = 60;

// Keeps one visitor from using up the free allowance. Counted per server, so it is a brake, not a wall.
const HOUR = 3_600_000, EACH = 12, ALL = 150;
let hits: { who: string; at: number }[] = [];

export async function POST(req: Request) {
  if (!aiOn()) return Response.json({ error: "AI isn't set up here" }, { status: 501 });
  const body = await req.json().catch(() => null), id = String(body?.id ?? ""), question = String(body?.question ?? "").trim();
  if (!DOC.test(id) || question.length < 3 || question.length > 300) return Response.json({ error: "Ask a question of up to 300 letters" }, { status: 400 });
  const who = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?", now = Date.now();
  hits = hits.filter((h) => now - h.at < HOUR);
  if (hits.length >= ALL || hits.filter((h) => h.who === who).length >= EACH) return Response.json({ error: "That's a lot of questions for one hour. Try again later, or add your own free key in AI settings." }, { status: 429 });
  const company = await known(id);
  if (!company) return Response.json({ error: "Signal doesn't have this filing" }, { status: 404 });
  hits.push({ who, at: now });
  try { return Response.json(await askFiling(ask, question, company, await textOf(id))); }
  catch (e) { console.warn("Couldn't answer", id, e instanceof Error ? e.message : e); return Response.json({ error: sorry(e) }, { status: 503 }); }
}
