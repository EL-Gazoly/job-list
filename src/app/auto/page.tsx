import type { Metadata } from "next";
import { AutoView } from "@/components/auto-view";
import { getAutoApply } from "@/lib/db";

export const metadata: Metadata = { title: "Auto-apply · Job Hunt" };
export const revalidate = 300;

export default async function Page() {
  return <AutoView auto={await getAutoApply(300)} />;
}
