import type { Metadata } from "next";
import { OutreachView } from "@/components/outreach-view";

export const metadata: Metadata = { title: "Outreach · Job Hunt" };

export default async function Page({ searchParams }: { searchParams: Promise<{ application?: string | string[] }> }) {
  const { application } = await searchParams;
  return <OutreachView application={typeof application === "string" ? application : ""} />;
}
