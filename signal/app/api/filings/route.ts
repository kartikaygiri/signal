import { getSnapshot } from "@/lib/snapshot";

/** BSE rewrites its feed about once a minute, so Signal looks once a minute, and only while someone is reading. */
export const revalidate = 60;

export async function GET() {
  const snapshot = await getSnapshot();
  return Response.json(snapshot, { status: snapshot ? 200 : 503 });
}
