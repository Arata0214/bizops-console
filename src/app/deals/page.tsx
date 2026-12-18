import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { DealsView } from "@/features/deals/DealsView";

export const metadata: Metadata = { title: "案件一覧" };

export default function DealsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DealsView />
    </Suspense>
  );
}
