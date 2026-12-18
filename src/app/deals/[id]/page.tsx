import type { Metadata } from "next";
import { DealDetailView } from "@/features/deals/DealDetailView";

export const metadata: Metadata = { title: "案件詳細" };

export default async function DealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DealDetailView id={id} />;
}
