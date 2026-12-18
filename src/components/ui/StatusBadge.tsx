import { DEAL_STATUS_LABEL } from "@/domain/dealStatus";
import { INVOICE_STATUS_LABEL } from "@/domain/invoice";
import type { DealStatus, InvoiceDisplayStatus } from "@/domain/types";
import { Badge, type BadgeTone } from "./Badge";

export const DEAL_TONE: Record<DealStatus, BadgeTone> = {
  negotiation: "gray",
  won: "amber",
  in_progress: "blue",
  delivered: "gray",
  invoiced: "amber",
  paid: "green",
};

export const INVOICE_TONE: Record<InvoiceDisplayStatus, BadgeTone> = {
  issued: "amber",
  overdue: "red",
  paid: "green",
};

export function DealStatusBadge({ status }: { status: DealStatus }) {
  return <Badge tone={DEAL_TONE[status]}>{DEAL_STATUS_LABEL[status]}</Badge>;
}

export function InvoiceStatusBadge({ status }: { status: InvoiceDisplayStatus }) {
  return <Badge tone={INVOICE_TONE[status]}>{INVOICE_STATUS_LABEL[status]}</Badge>;
}
