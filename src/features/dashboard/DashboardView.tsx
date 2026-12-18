"use client";

import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarClock, CircleDollarSign, Target, Wallet } from "lucide-react";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/EmptyState";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { DEAL_TONE, DealStatusBadge, InvoiceStatusBadge } from "@/components/ui/StatusBadge";
import { computeKpis, isActive, monthlyRevenue, statusSummary } from "@/domain/analytics";
import { diffDays, formatDate, relativeDays } from "@/domain/dates";
import { dealAmount } from "@/domain/deal";
import { DEAL_STATUS_LABEL } from "@/domain/dealStatus";
import { invoiceDisplayStatus } from "@/domain/invoice";
import { formatYenCompact } from "@/domain/money";
import { useLookups } from "@/lib/lookups";
import { useStore } from "@/lib/store";
import { GuideCard } from "@/components/layout/GuideCard";
import { RevenueChart } from "./RevenueChart";

const BAR_COLOR = { gray: "bg-zinc-400", amber: "bg-warning", blue: "bg-accent", green: "bg-success", red: "bg-danger" } as const;

export function DashboardView() {
  const { data, today } = useStore();
  const { customerName } = useLookups();
  const deals = useMemo(() => data?.deals ?? [], [data]);
  const invoices = useMemo(() => data?.invoices ?? [], [data]);

  const kpis = useMemo(() => computeKpis(deals, invoices, today), [deals, invoices, today]);
  const series = useMemo(() => monthlyRevenue(deals, today, 6), [deals, today]);
  const summary = useMemo(() => statusSummary(deals), [deals]);
  const activeDeals = useMemo(() => deals.filter((d) => isActive(d.status)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5), [deals]);
  const attention = useMemo(
    () =>
      invoices
        .filter((i) => i.status === "issued")
        .map((i) => ({ ...i, display: invoiceDisplayStatus(i, today) }))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [invoices, today],
  );

  const delta = kpis.monthForecastPrev > 0 ? (kpis.monthForecast - kpis.monthForecastPrev) / kpis.monthForecastPrev : null;
  const month = Number(today.slice(5, 7));
  const maxCount = Math.max(1, ...summary.map((s) => s.count));

  return (
    <>
      <PageHeader title="ダッシュボード" description={`${today.slice(0, 4)}年${month}月の状況 ・ ${formatDate(today)} 時点`} />
      <GuideCard />

      <section aria-label="主要指標" className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Kpi
          icon={CircleDollarSign}
          label="今月売上見込"
          value={formatYenCompact(kpis.monthForecast)}
          sub={
            delta === null ? (
              "前月実績なし"
            ) : (
              <span className={cn("inline-flex items-center gap-0.5 font-medium", delta >= 0 ? "text-success" : "text-danger")}>
                {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                前月比 {delta >= 0 ? "+" : ""}
                {Math.round(delta * 100)}%
              </span>
            )
          }
        />
        <Kpi icon={BriefcaseBusiness} label="進行中案件" value={`${kpis.activeDeals}件`} sub={`受注〜納品 合計 ${formatYenCompact(kpis.activeDealsAmount)}`} />
        <Kpi
          icon={Wallet}
          label="未入金請求"
          value={formatYenCompact(kpis.unpaidTotal)}
          sub={
            <span>
              {kpis.unpaidCount}件
              {kpis.overdueCount > 0 && (
                <span className="ml-1.5 inline-flex items-center gap-0.5 font-medium text-danger">
                  <AlertTriangle className="size-3" aria-hidden />
                  期限超過 {kpis.overdueCount}件
                </span>
              )}
            </span>
          }
        />
        <Kpi icon={Target} label="受注率 / 平均案件単価" value={`${Math.round(kpis.winRate * 100)}%`} sub={`平均 ${formatYenCompact(kpis.avgDealAmount)} ・ 商談中 ${formatYenCompact(kpis.pipelineAmount)}`} />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="月別売上推移" description="直近6ヶ月 ・ 棒にカーソルを合わせると金額を表示" />
          <div className="px-5 pb-5">
            <RevenueChart points={series} />
          </div>
        </Card>

        <Card>
          <CardHeader title="ステータス別案件" description={`全 ${deals.length} 件`} action={<SeeAll href="/deals" />} />
          <ul className="space-y-1 px-3 pb-4">
            {summary.map((s) => (
              <li key={s.status}>
                <Link href={`/deals?status=${s.status}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-hover">
                  <span className="w-12 shrink-0 text-[13px] text-ink-muted">{DEAL_STATUS_LABEL[s.status]}</span>
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line-soft">
                    <span className={cn("block h-full rounded-full", BAR_COLOR[DEAL_TONE[s.status]])} style={{ width: `${(s.count / maxCount) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right text-[13px] font-medium tabular-nums">{s.count}</span>
                  <span className="hidden w-20 text-right text-xs text-ink-subtle tabular-nums sm:block lg:hidden xl:block">{formatYenCompact(s.amount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="直近の進行中案件" description="受注〜納品の案件を納期順に表示" action={<SeeAll href="/deals?status=in_progress" />} />
          {activeDeals.length === 0 ? (
            <EmptyState icon={BriefcaseBusiness} title="進行中の案件はありません" />
          ) : (
            <div className="overflow-x-auto px-2 pb-3">
              <table className="data-table">
                <tbody>
                  {activeDeals.map((d) => {
                    const days = diffDays(today, d.dueDate);
                    return (
                      <tr key={d.id}>
                        <td className="max-w-0 w-full">
                          <Link href={`/deals/${d.id}`} className="block truncate font-medium hover:text-accent">
                            {d.title}
                          </Link>
                          <span className="block truncate text-xs text-ink-subtle">{customerName(d.customerId)}</span>
                        </td>
                        <td className="hidden sm:table-cell">
                          <DealStatusBadge status={d.status} />
                        </td>
                        <td className="num">
                          <Money value={dealAmount(d)} className="text-[13px]" />
                          <span className={cn("block text-xs", d.status === "delivered" ? "text-ink-subtle" : days < 0 ? "text-danger" : days <= 7 ? "text-warning" : "text-ink-subtle")}>{d.status === "delivered" ? "納品済・請求待ち" : `納期 ${relativeDays(today, d.dueDate)}`}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="期限超過・入金予定の請求" description="未入金の請求書を支払期限順に表示" action={<SeeAll href="/invoices" />} />
          {attention.length === 0 ? (
            <EmptyState icon={CalendarClock} title="未入金の請求はありません" description="すべての請求書が入金済みです。" />
          ) : (
            <div className="overflow-x-auto px-2 pb-3">
              <table className="data-table">
                <tbody>
                  {attention.map((i) => (
                    <tr key={i.id}>
                      <td className="max-w-0 w-full">
                        <span className="block truncate font-medium">{customerName(i.customerId)}</span>
                        <span className="block truncate text-xs text-ink-subtle tabular-nums">{i.number}</span>
                      </td>
                      <td className="hidden sm:table-cell">
                        <InvoiceStatusBadge status={i.display} />
                      </td>
                      <td className="num">
                        <Money value={i.total} className="text-[13px]" />
                        <span className={cn("block text-xs", i.display === "overdue" ? "font-medium text-danger" : "text-ink-subtle")}>
                          期限 {formatDate(i.dueDate).slice(5)}（{relativeDays(today, i.dueDate)}）
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function Kpi({ icon: Icon, label, value, sub }: { icon: typeof Wallet; label: string; value: string; sub: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-ink-muted">{label}</p>
        <Icon className="size-4 text-ink-subtle" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <div className="mt-1 text-xs text-ink-subtle tabular-nums">{sub}</div>
    </Card>
  );
}

function SeeAll({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-0.5 text-xs font-medium text-accent hover:underline">
      すべて表示
      <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  );
}
