import type { LineItem } from "./types";

/** 消費税率（%）。整数で保持し浮動小数点誤差を避ける。 */
export const TAX_RATE_PERCENT = 10;

/** 明細行の金額。数量に小数（0.5人月など）を許容し、円未満は切り捨て。 */
export function lineAmount(item: Pick<LineItem, "quantity" | "unitPrice">): number {
  // 0.1 * 3 のような誤差で 1 円ずれるのを防ぐため、小数第6位で丸めてから切り捨てる
  const raw = Math.round(item.quantity * item.unitPrice * 1e6) / 1e6;
  return Math.floor(raw);
}

/** 消費税額。請求書単位で税率ごとに 1 回だけ計算し、1 円未満は切り捨て。 */
export function calcTax(subtotal: number, ratePercent: number = TAX_RATE_PERCENT): number {
  if (subtotal <= 0) return 0;
  return Math.floor((subtotal * ratePercent) / 100);
}

export interface Totals {
  subtotal: number;
  tax: number;
  total: number;
}

export function calcTotals(items: ReadonlyArray<Pick<LineItem, "quantity" | "unitPrice">>): Totals {
  const subtotal = items.reduce((sum, item) => sum + lineAmount(item), 0);
  const tax = calcTax(subtotal);
  return { subtotal, tax, total: subtotal + tax };
}

const yen = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" });
const num = new Intl.NumberFormat("ja-JP");

export function formatYen(value: number): string {
  return yen.format(value);
}

export function formatNumber(value: number): string {
  return num.format(value);
}

/** KPI 用の短縮表記（例: 1,234万円） */
export function formatYenCompact(value: number): string {
  if (Math.abs(value) >= 10_000) {
    return `${num.format(Math.round(value / 10_000))}万円`;
  }
  return `${num.format(value)}円`;
}
