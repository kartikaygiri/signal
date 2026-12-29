import { getSnapshot } from "@/lib/snapshot";

export const revalidate = 300;

export async function GET() {
  const snapshot = await getSnapshot();
  return Response.json(snapshot, { status: snapshot ? 200 : 503 });
}
