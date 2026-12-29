import Tracker from "@/components/Tracker";
import { getSnapshot } from "@/lib/snapshot";

export const revalidate = 300;

export default async function Page() {
  return <Tracker first={await getSnapshot()} />;
}
