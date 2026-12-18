import { describe, expect, it } from "vitest";
import { calcTax, calcTotals, formatYen, lineAmount } from "../money";
import { createInvoiceFromDeal, defaultDueDate, invoiceDisplayStatus, markInvoicePaid, nextInvoiceNumber } from "../invoice";
import { issueInvoiceForDeal, recordPayment } from "../deal";
import { DomainError } from "../errors";
import type { Deal } from "../types";

describe("消費税・金額計算", () => {
  it("消費税は10%で1円未満を切り捨てる", () => {
    expect(calcTax(1000)).toBe(100);
    expect(calcTax(1009)).toBe(100);
    expect(calcTax(1019)).toBe(101);
    expect(calcTax(99)).toBe(9);
    expect(calcTax(0)).toBe(0);
    expect(calcTax(-500)).toBe(0);
  });

  it("明細金額は数量×単価で、小数数量の端数を切り捨てる", () => {
    expect(lineAmount({ quantity: 3, unitPrice: 1000 })).toBe(3000);
    expect(lineAmount({ quantity: 0.5, unitPrice: 700001 })).toBe(350000);
    // 浮動小数点誤差（0.1*3=0.30000000000000004）で1円ずれない
    expect(lineAmount({ quantity: 0.1, unitPrice: 30 })).toBe(3);
    expect(lineAmount({ quantity: 0.7, unitPrice: 10 })).toBe(7);
  });

  it("小計・税・合計を計算する（税は小計に対して1回だけ計算）", () => {
    const totals = calcTotals([
      { quantity: 1, unitPrice: 333 },
      { quantity: 1, unitPrice: 333 },
      { quantity: 1, unitPrice: 333 },
    ]);
    expect(totals).toEqual({ subtotal: 999, tax: 99, total: 1098 });
    expect(calcTotals([])).toEqual({ subtotal: 0, tax: 0, total: 0 });
  });

  it("円表記は ja-JP 形式", () => {
    expect(formatYen(1234567)).toMatch(/1,234,567/);
  });
});

const deal: Deal = {
  id: "d1", code: "PJ-1", title: "予約管理", customerId: "c1", owner: "藤代 航", status: "delivered",
  dueDate: "2026-12-10",
  lineItems: [
    { id: "l1", name: "開発", quantity: 16, unit: "人日", unitPrice: 70000 },
    { id: "l2", name: "ディレクション", quantity: 1, unit: "式", unitPrice: 200001 },
  ],
  tasks: [], activities: [], createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-01T00:00:00Z",
};
let n = 0;
const meta = { actor: "経理", now: "2026-12-18T10:00:00Z", newId: () => `x${++n}` };

describe("請求書", () => {
  it("見積明細を引き継いで請求書を作成する", () => {
    const inv = createInvoiceFromDeal({ deal, existingInvoices: [], issueDate: "2026-12-18", id: "i1" });
    expect(inv.subtotal).toBe(1_320_001);
    expect(inv.tax).toBe(132_000);
    expect(inv.total).toBe(1_452_001);
    expect(inv.number).toBe("INV-202612-001");
    expect(inv.dueDate).toBe("2027-01-31");
    expect(inv.lineItems).not.toBe(deal.lineItems);
    expect(inv.lineItems).toEqual(deal.lineItems);
  });

  it("請求書番号は同月内で連番採番する", () => {
    expect(nextInvoiceNumber([{ number: "INV-202612-001" }, { number: "INV-202612-007" }, { number: "INV-202611-020" }], "2026-12-01")).toBe("INV-202612-008");
  });

  it("支払期限は翌月末（月末日の差異を考慮）", () => {
    expect(defaultDueDate("2027-01-31")).toBe("2027-02-28");
    expect(defaultDueDate("2028-01-15")).toBe("2028-02-29");
  });

  it("納品以外のステータスや発行済み案件では請求書を作成できない", () => {
    expect(() => createInvoiceFromDeal({ deal: { ...deal, status: "in_progress" }, existingInvoices: [], issueDate: "2026-12-18", id: "i" })).toThrow(DomainError);
    const inv = createInvoiceFromDeal({ deal, existingInvoices: [], issueDate: "2026-12-18", id: "i1" });
    expect(() => createInvoiceFromDeal({ deal, existingInvoices: [inv], issueDate: "2026-12-18", id: "i2" })).toThrow("発行済み");
  });

  it("期限超過は支払期限と今日から導出する", () => {
    expect(invoiceDisplayStatus({ status: "issued", dueDate: "2026-12-17" }, "2026-12-18")).toBe("overdue");
    expect(invoiceDisplayStatus({ status: "issued", dueDate: "2026-12-18" }, "2026-12-18")).toBe("issued");
    expect(invoiceDisplayStatus({ status: "paid", dueDate: "2026-01-01" }, "2026-12-18")).toBe("paid");
  });

  it("請求書発行で案件が請求済に遷移し、入金消込で入金済に連携する", () => {
    const issued = issueInvoiceForDeal(deal, [], "2026-12-18", meta);
    expect(issued.deal.status).toBe("invoiced");
    expect(issued.deal.activities.map((a) => a.kind)).toEqual(["invoice", "status"]);

    const paid = recordPayment(issued.invoice, issued.deal, [issued.invoice], "2026-12-20", meta);
    expect(paid.invoice.status).toBe("paid");
    expect(paid.invoice.paidAt).toBe("2026-12-20");
    expect(paid.deal?.status).toBe("paid");
  });

  it("二重の入金消込は拒否する", () => {
    const inv = createInvoiceFromDeal({ deal, existingInvoices: [], issueDate: "2026-12-18", id: "i1" });
    const paid = markInvoicePaid(inv, "2026-12-19");
    expect(() => markInvoicePaid(paid, "2026-12-20")).toThrow(DomainError);
  });
});
