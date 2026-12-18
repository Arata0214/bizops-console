import type { Metadata } from "next";
import { InvoicesView } from "@/features/invoices/InvoicesView";

export const metadata: Metadata = { title: "請求管理" };

export default function InvoicesPage() {
  return <InvoicesView />;
}
