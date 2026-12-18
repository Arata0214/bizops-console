import { assertTransition, DEAL_STATUS_LABEL, type TransitionContext } from "./dealStatus";
import { DomainError } from "./errors";
import { createInvoiceFromDeal, markInvoicePaid } from "./invoice";
import { calcTotals, formatYen } from "./money";
import type { Activity, ActivityKind, Deal, DealStatus, Invoice, ISODate } from "./types";

export function dealAmount(deal: Pick<Deal, "lineItems">): number {
  return calcTotals(deal.lineItems).subtotal;
}

export interface Meta {
  actor: string;
  now: string; // ISO datetime
  newId: () => string;
}

export function withActivity(deal: Deal, kind: ActivityKind, message: string, meta: Meta): Deal {
  const activity: Activity = { id: meta.newId(), kind, message, actor: meta.actor, at: meta.now };
  return { ...deal, activities: [activity, ...deal.activities], updatedAt: meta.now };
}

export function transitionDeal(deal: Deal, to: DealStatus, meta: Meta, ctx?: TransitionContext): Deal {
  assertTransition(deal.status, to, ctx);
  const moved: Deal = { ...deal, status: to };
  return withActivity(
    moved,
    "status",
    `ステータスを「${DEAL_STATUS_LABEL[deal.status]}」から「${DEAL_STATUS_LABEL[to]}」に変更`,
    meta,
  );
}

/** 見積から請求書を発行し、案件を「請求済」へ遷移させる */
export function issueInvoiceForDeal(
  deal: Deal,
  invoices: readonly Invoice[],
  issueDate: ISODate,
  meta: Meta,
): { deal: Deal; invoice: Invoice } {
  const invoice = createInvoiceFromDeal({ deal, existingInvoices: invoices, issueDate, id: meta.newId() });
  let next = transitionDeal(deal, "invoiced", meta, { via: "invoice" });
  next = withActivity(next, "invoice", `請求書 ${invoice.number}（${formatYen(invoice.total)}）を発行`, meta);
  return { deal: next, invoice };
}

/** 入金消込。紐づく案件の全請求が入金済になれば案件も「入金済」へ連携する */
export function recordPayment(
  invoice: Invoice,
  deal: Deal | undefined,
  allInvoices: readonly Invoice[],
  paidAt: ISODate,
  meta: Meta,
): { invoice: Invoice; deal?: Deal } {
  const paid = markInvoicePaid(invoice, paidAt);
  if (!deal) return { invoice: paid };
  if (deal.id !== invoice.dealId) throw new DomainError("請求書と案件の紐づけが一致しません");
  const related = allInvoices.filter((i) => i.dealId === deal.id).map((i) => (i.id === paid.id ? paid : i));
  let next = withActivity(deal, "payment", `請求書 ${paid.number} の入金を確認（${formatYen(paid.total)}）`, meta);
  if (deal.status === "invoiced" && related.every((i) => i.status === "paid")) {
    next = transitionDeal(next, "paid", meta, { via: "payment", invoices: related });
  }
  return { invoice: paid, deal: next };
}
