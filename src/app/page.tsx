import { Board } from "@/components/board";
import { getApplications, getAutoApply } from "@/lib/db";

// Cached for 60s instead of reading all 158 rows on every request; mutations call
// revalidatePath("/") so the page still refreshes immediately after a write.
export const revalidate = 300;

export default async function Page() {
  const [items, auto] = await Promise.all([getApplications(300), getAutoApply(300)]);
  return <Board items={items} auto={auto} />;
}
