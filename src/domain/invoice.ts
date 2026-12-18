import { addMonths, endOfMonth, monthKey } from "./dates";
import { DomainError } from "./errors";
import { calcTotals } from "./money";
import type { Deal, Invoice, InvoiceDisplayStatus, ISODate } from "./types";

export const INVOICE_STATUS_LABEL: Record<InvoiceDisplayStatus, string> = {
  issued: "請求済",
  overdue: "期限超過",
  paid: "入金済",
};

export function invoiceDisplayStatus(invoice: Pick<Invoice, "status" | "dueDate">, today: ISODate): InvoiceDisplayStatus {
  if (invoice.status === "paid") return "paid";
  return invoice.dueDate < today ? "overdue" : "issued";
}

/** 支払期限: 発行月の翌月末（受託制作で一般的な「月末締め翌月末払い」） */
export function defaultDueDate(issueDate: ISODate): ISODate {
  return endOfMonth(addMonths(`${monthKey(issueDate)}-01`, 1));
}

/** 請求書番号: INV-YYYYMM-連番3桁（同月内で採番） */
export function nextInvoiceNumber(existing: readonly Pick<Invoice, "number">[], issueDate: ISODate): string {
  const prefix = `INV-${issueDate.slice(0, 4)}${issueDate.slice(5, 7)}-`;
  const max = existing
    .filter((i) => i.number.startsWith(prefix))
    .map((i) => Number(i.number.slice(prefix.length)))
    .filter((n) => Number.isFinite(n))
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export interface CreateInvoiceInput {
  deal: Deal;
  existingInvoices: readonly Invoice[];
  issueDate: ISODate;
  id: string;
}

export function canIssueInvoice(deal: Deal, invoices: readonly Invoice[]): { ok: true } | { ok: false; reason: string } {
  if (invoices.some((i) => i.dealId === deal.id)) {
    return { ok: false, reason: "この案件の請求書は発行済みです" };
  }
  if (deal.status !== "delivered") {
    return { ok: false, reason: "請求書はステータスが「納品」の案件のみ発行できます" };
  }
  if (deal.lineItems.length === 0) {
    return { ok: false, reason: "見積明細が1件以上必要です" };
  }
  if (calcTotals(deal.lineItems).subtotal <= 0) {
    return { ok: false, reason: "見積金額が0円のため請求書を発行できません" };
  }
  return { ok: true };
}

/** 見積明細を引き継いで請求書を生成する（明細はスナップショットとしてコピー） */
export function createInvoiceFromDeal({ deal, existingInvoices, issueDate, id }: CreateInvoiceInput): Invoice {
  const check = canIssueInvoice(deal, existingInvoices);
  if (!check.ok) throw new DomainError(check.reason);
  const totals = calcTotals(deal.lineItems);
  return {
    id,
    number: nextInvoiceNumber(existingInvoices, issueDate),
    dealId: deal.id,
    customerId: deal.customerId,
    issueDate,
    dueDate: defaultDueDate(issueDate),
    lineItems: deal.lineItems.map((li) => ({ ...li })),
    ...totals,
    status: "issued",
  };
}

export function markInvoicePaid(invoice: Invoice, paidAt: ISODate): Invoice {
  if (invoice.status === "paid") throw new DomainError("この請求書は入金消込済みです");
  return { ...invoice, status: "paid", paidAt };
}
