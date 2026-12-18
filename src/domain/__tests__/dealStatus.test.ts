import { describe, expect, it } from "vitest";
import { canTransition, DEAL_TRANSITIONS, transitionOptions } from "../dealStatus";
import { transitionDeal } from "../deal";
import { DomainError } from "../errors";
import type { Deal, Invoice } from "../types";
import { DEAL_STATUSES } from "../types";

const meta = { actor: "テスト担当", now: "2026-12-18T09:00:00.000Z", newId: (() => { let i = 0; return () => `id${++i}`; })() };

const baseDeal: Deal = {
  id: "d1", code: "PJ-1", title: "テスト案件", customerId: "c1", owner: "中嶋 怜", status: "negotiation",
  dueDate: "2026-12-31", lineItems: [], tasks: [], activities: [], createdAt: meta.now, updatedAt: meta.now,
};

describe("案件ステータスの状態機械", () => {
  it("正方向の手動遷移（商談中→受注→進行中→納品）を許可する", () => {
    expect(canTransition("negotiation", "won").ok).toBe(true);
    expect(canTransition("won", "in_progress").ok).toBe(true);
    expect(canTransition("in_progress", "delivered").ok).toBe(true);
  });

  it("差し戻し（受注→商談中、納品→進行中）を許可する", () => {
    expect(canTransition("won", "negotiation").ok).toBe(true);
    expect(canTransition("delivered", "in_progress").ok).toBe(true);
  });

  it("段階を飛ばす遷移を拒否する", () => {
    const r = canTransition("negotiation", "delivered");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("遷移できません");
    expect(canTransition("won", "paid", { via: "payment" }).ok).toBe(false);
  });

  it("入金済は終端状態でどこにも遷移できない", () => {
    expect(DEAL_TRANSITIONS.paid).toEqual([]);
    for (const s of DEAL_STATUSES) expect(canTransition("paid", s).ok).toBe(false);
  });

  it("請求済へは請求書発行経由でのみ遷移できる", () => {
    expect(canTransition("delivered", "invoiced").ok).toBe(false);
    expect(canTransition("delivered", "invoiced", { via: "invoice" }).ok).toBe(true);
  });

  it("入金済へは全請求書が入金済の場合のみ遷移できる", () => {
    const unpaid = { status: "issued" } as Invoice;
    const paid = { status: "paid" } as Invoice;
    expect(canTransition("invoiced", "paid").ok).toBe(false);
    expect(canTransition("invoiced", "paid", { via: "payment", invoices: [paid, unpaid] }).ok).toBe(false);
    expect(canTransition("invoiced", "paid", { via: "payment", invoices: [] }).ok).toBe(false);
    expect(canTransition("invoiced", "paid", { via: "payment", invoices: [paid] }).ok).toBe(true);
  });

  it("transitionDeal は不正な遷移で DomainError を投げる", () => {
    expect(() => transitionDeal(baseDeal, "paid", meta)).toThrow(DomainError);
  });

  it("transitionDeal は遷移時に活動ログを自動記録する", () => {
    const next = transitionDeal(baseDeal, "won", meta);
    expect(next.status).toBe("won");
    expect(next.activities[0]?.kind).toBe("status");
    expect(next.activities[0]?.message).toContain("「商談中」から「受注」");
    expect(baseDeal.activities).toHaveLength(0); // 元オブジェクトは不変
  });

  it("transitionOptions は UI 用に遷移候補と可否を返す", () => {
    const opts = transitionOptions({ status: "delivered" });
    expect(opts.map((o) => o.to)).toEqual(["invoiced", "in_progress"]);
    expect(opts[0]?.check.ok).toBe(false);
    expect(opts[1]?.direction).toBe("back");
  });
});
