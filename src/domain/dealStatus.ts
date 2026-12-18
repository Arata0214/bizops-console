import { DomainError } from "./errors";
import type { Deal, DealStatus, Invoice } from "./types";

export const DEAL_STATUS_LABEL: Record<DealStatus, string> = {
  negotiation: "商談中",
  won: "受注",
  in_progress: "進行中",
  delivered: "納品",
  invoiced: "請求済",
  paid: "入金済",
};

/**
 * 案件の状態機械。キーから遷移可能な状態のみを列挙する。
 * 差し戻し（受注→商談中、納品→進行中）は現場の実態に合わせて許可している。
 */
export const DEAL_TRANSITIONS: Record<DealStatus, readonly DealStatus[]> = {
  negotiation: ["won"],
  won: ["in_progress", "negotiation"],
  in_progress: ["delivered"],
  delivered: ["invoiced", "in_progress"],
  invoiced: ["paid"],
  paid: [],
};

/** 手動ボタンでは遷移できず、別の業務操作によってのみ到達する状態 */
export const SYSTEM_DRIVEN: Partial<Record<DealStatus, string>> = {
  invoiced: "「見積から請求書を作成」で請求書を発行すると自動的に遷移します",
  paid: "請求管理で入金消込を行うと自動的に遷移します",
};

export interface TransitionContext {
  /** 業務操作（請求書発行・入金消込）経由の遷移か */
  via?: "manual" | "invoice" | "payment";
  invoices?: readonly Invoice[];
}

export type TransitionCheck = { ok: true } | { ok: false; reason: string };

export function canTransition(
  from: DealStatus,
  to: DealStatus,
  ctx: TransitionContext = {},
): TransitionCheck {
  const via = ctx.via ?? "manual";
  if (from === to) return { ok: false, reason: "現在と同じステータスです" };
  if (!DEAL_TRANSITIONS[from].includes(to)) {
    return {
      ok: false,
      reason: `「${DEAL_STATUS_LABEL[from]}」から「${DEAL_STATUS_LABEL[to]}」へは遷移できません`,
    };
  }
  if (to === "invoiced" && via !== "invoice") {
    return { ok: false, reason: SYSTEM_DRIVEN.invoiced! };
  }
  if (to === "paid") {
    if (via !== "payment") return { ok: false, reason: SYSTEM_DRIVEN.paid! };
    const invoices = ctx.invoices ?? [];
    if (invoices.length === 0 || invoices.some((i) => i.status !== "paid")) {
      return { ok: false, reason: "未入金の請求書が残っています" };
    }
  }
  return { ok: true };
}

export function assertTransition(from: DealStatus, to: DealStatus, ctx?: TransitionContext): void {
  const result = canTransition(from, to, ctx);
  if (!result.ok) throw new DomainError(result.reason);
}

/** UI に表示する遷移候補（不可の場合は理由付き） */
export function transitionOptions(
  deal: Pick<Deal, "status">,
): { to: DealStatus; check: TransitionCheck; direction: "forward" | "back" }[] {
  const order = (s: DealStatus) => Object.keys(DEAL_TRANSITIONS).indexOf(s);
  return DEAL_TRANSITIONS[deal.status].map((to) => ({
    to,
    check: canTransition(deal.status, to),
    direction: order(to) > order(deal.status) ? "forward" : "back",
  }));
}
