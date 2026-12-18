import { addMonths, monthKey } from "./dates";
import { dealAmount } from "./deal";
import { invoiceDisplayStatus } from "./invoice";
import type { Deal, DealStatus, Invoice, ISODate } from "./types";
import { DEAL_STATUSES } from "./types";

const CONFIRMED: ReadonlySet<DealStatus> = new Set(["won", "in_progress", "delivered", "invoiced", "paid"]);
const ACTIVE: ReadonlySet<DealStatus> = new Set(["won", "in_progress", "delivered"]);

export function isConfirmed(status: DealStatus): boolean {
  return CONFIRMED.has(status);
}
export function isActive(status: DealStatus): boolean {
  return ACTIVE.has(status);
}

export interface MonthlyPoint {
  month: string; // YYYY-MM
  label: string; // 7月
  amount: number;
  dealCount: number;
  isCurrent: boolean;
}

/** 納期月ベースの売上（受注以降の案件の税抜金額）を直近 n ヶ月分集計 */
export function monthlyRevenue(deals: readonly Deal[], today: ISODate, months = 6): MonthlyPoint[] {
  const current = monthKey(today);
  const points: MonthlyPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const key = monthKey(addMonths(`${current}-01`, -i));
    const inMonth = deals.filter((d) => isConfirmed(d.status) && monthKey(d.dueDate) === key);
    points.push({
      month: key,
      label: `${Number(key.slice(5, 7))}月`,
      amount: inMonth.reduce((s, d) => s + dealAmount(d), 0),
      dealCount: inMonth.length,
      isCurrent: key === current,
    });
  }
  return points;
}

export interface Kpis {
  monthForecast: number;
  monthForecastPrev: number;
  activeDeals: number;
  activeDealsAmount: number;
  unpaidTotal: number;
  unpaidCount: number;
  overdueCount: number;
  winRate: number; // 0-1
  avgDealAmount: number;
  pipelineAmount: number;
}

export function computeKpis(deals: readonly Deal[], invoices: readonly Invoice[], today: ISODate): Kpis {
  const series = monthlyRevenue(deals, today, 2);
  const active = deals.filter((d) => isActive(d.status));
  const unpaid = invoices.filter((i) => i.status !== "paid");
  const confirmed = deals.filter((d) => isConfirmed(d.status));
  return {
    monthForecast: series[1]?.amount ?? 0,
    monthForecastPrev: series[0]?.amount ?? 0,
    activeDeals: active.length,
    activeDealsAmount: active.reduce((s, d) => s + dealAmount(d), 0),
    unpaidTotal: unpaid.reduce((s, i) => s + i.total, 0),
    unpaidCount: unpaid.length,
    overdueCount: unpaid.filter((i) => invoiceDisplayStatus(i, today) === "overdue").length,
    winRate: deals.length === 0 ? 0 : confirmed.length / deals.length,
    avgDealAmount: confirmed.length === 0 ? 0 : Math.round(confirmed.reduce((s, d) => s + dealAmount(d), 0) / confirmed.length),
    pipelineAmount: deals.filter((d) => d.status === "negotiation").reduce((s, d) => s + dealAmount(d), 0),
  };
}

export function statusSummary(deals: readonly Deal[]): { status: DealStatus; count: number; amount: number }[] {
  return DEAL_STATUSES.map((status) => {
    const list = deals.filter((d) => d.status === status);
    return { status, count: list.length, amount: list.reduce((s, d) => s + dealAmount(d), 0) };
  });
}
