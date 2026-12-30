import { everyone, SECTORS } from "@/lib/listing";

export const dynamic = "force-static";

/** The list behind the command bar: ticker, name and sector number. */
export const GET = () => Response.json({ sectors: SECTORS, companies: everyone() });
