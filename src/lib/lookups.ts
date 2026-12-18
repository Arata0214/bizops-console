"use client";

import { useMemo } from "react";
import type { Customer, Invoice } from "@/domain/types";
import { useStore } from "./store";

export function useLookups() {
  const { data } = useStore();
  return useMemo(() => {
    const customers = new Map<string, Customer>();
    const invoicesByDeal = new Map<string, Invoice[]>();
    for (const c of data?.customers ?? []) customers.set(c.id, c);
    for (const inv of data?.invoices ?? []) {
      const list = invoicesByDeal.get(inv.dealId) ?? [];
      list.push(inv);
      invoicesByDeal.set(inv.dealId, list);
    }
    const customerName = (id: string) => customers.get(id)?.name ?? "（削除された顧客）";
    return { customers, invoicesByDeal, customerName };
  }, [data]);
}
