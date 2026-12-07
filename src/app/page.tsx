import { Board } from "@/components/board";
import { getApplications, getAutoApply } from "@/lib/db";

export const dynamic = "force-dynamic"; // always read the latest from the database

export default async function Page() {
  const [items, auto] = await Promise.all([getApplications(), getAutoApply()]);
  return <Board items={items} auto={auto} />;
}
