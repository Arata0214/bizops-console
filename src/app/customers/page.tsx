import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { CustomersView } from "@/features/customers/CustomersView";

export const metadata: Metadata = { title: "顧客管理" };

export default function CustomersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CustomersView />
    </Suspense>
  );
}
