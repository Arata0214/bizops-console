"use client";

import { ArrowDownUp, Download, FolderSearch, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Field";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { DealStatusBadge } from "@/components/ui/StatusBadge";
import { toCsv } from "@/domain/csv";
import { diffDays, formatDate, formatDateTime } from "@/domain/dates";
import { dealAmount } from "@/domain/deal";
import { DEAL_STATUS_LABEL } from "@/domain/dealStatus";
import { calcTotals } from "@/domain/money";
import { DEAL_STATUSES, type Deal, type DealStatus } from "@/domain/types";
import { downloadText } from "@/lib/download";
import { useLookups } from "@/lib/lookups";
import { useStore } from "@/lib/store";
import { useToast } from "@/lib/toast";
import { DealFormModal } from "./DealFormModal";

type Filter = "all" | DealStatus;
type SortKey = "updated" | "amountDesc" | "amountAsc" | "due";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "updated", label: "更新日が新しい順" },
  { value: "due", label: "納期が近い順" },
  { value: "amountDesc", label: "金額が高い順" },
  { value: "amountAsc", label: "金額が低い順" },
];

const isFilter = (v: string | null): v is Filter => v === "all" || (DEAL_STATUSES as readonly string[]).includes(v ?? "");

export function DealsView() {
  const { data, today, can, denyReason, deleteDeal, restoreDeal } = useStore();
  const { customerName, invoicesByDeal } = useLookups();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const statusParam = params.get("status");
  const filter: Filter = isFilter(statusParam) ? statusParam : "all";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("updated");
  const [creating, setCreating] = useState(false);

  const deals = useMemo(() => data?.deals ?? [], [data]);

  const changeFilter = (f: Filter) => {
    router.replace(f === "all" ? pathname : `${pathname}?status=${f}`, { scroll: false });
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = deals.filter((d) => {
      if (filter !== "all" && d.status !== filter) return false;
      if (!q) return true;
      return [d.title, d.code, d.owner, customerName(d.customerId)].some((s) => s.toLowerCase().includes(q));
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sort) {
        case "amountDesc":
          return dealAmount(b) - dealAmount(a);
        case "amountAsc":
          return dealAmount(a) - dealAmount(b);
        case "due":
          return a.dueDate.localeCompare(b.dueDate);
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
    return sorted;
  }, [deals, filter, query, sort, customerName]);

  const segments = [
    { value: "all" as Filter, label: "すべて", count: deals.length },
    ...DEAL_STATUSES.map((s) => ({ value: s as Filter, label: DEAL_STATUS_LABEL[s], count: deals.filter((d) => d.status === s).length })),
  ];

  const exportCsv = () => {
    const csv = toCsv<Deal>(rows, [
      { header: "案件コード", value: (d) => d.code },
      { header: "案件名", value: (d) => d.title },
      { header: "顧客", value: (d) => customerName(d.customerId) },
      { header: "ステータス", value: (d) => DEAL_STATUS_LABEL[d.status] },
      { header: "担当者", value: (d) => d.owner },
      { header: "納期", value: (d) => d.dueDate },
      { header: "金額（税抜）", value: (d) => dealAmount(d) },
      { header: "消費税", value: (d) => calcTotals(d.lineItems).tax },
      { header: "合計（税込）", value: (d) => calcTotals(d.lineItems).total },
      { header: "更新日時", value: (d) => formatDateTime(d.updatedAt) },
    ]);
    downloadText(`deals_${today.replace(/-/g, "")}.csv`, csv);
    toast({ message: `${rows.length}件の案件を CSV に出力しました` });
  };

  const remove = (deal: Deal) => {
    const removed = deleteDeal(deal.id);
    if (removed) {
      toast({ message: `「${removed.title}」を削除しました`, action: { label: "元に戻す", onClick: () => restoreDeal(removed) } });
    }
  };

  const total = rows.reduce((s, d) => s + dealAmount(d), 0);

  return (
    <>
      <PageHeader
        title="案件一覧"
        description="商談から入金までの案件を一元管理します"
        actions={
          <>
            <Button icon={<Download className="size-4" aria-hidden />} onClick={exportCsv} disabled={rows.length === 0} disabledReason={denyReason("data.export")}>
              CSV出力
            </Button>
            <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)} disabledReason={denyReason("deal.create")}>
              新規案件
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line-soft p-4">
          <SegmentedTabs label="ステータスで絞り込み" segments={segments} value={filter} onChange={changeFilter} />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput label="案件を検索" value={query} onChange={setQuery} placeholder="案件名・顧客・担当者・コードで検索" className="sm:max-w-sm sm:flex-1" />
            <div className="flex items-center gap-2 sm:ml-auto">
              <ArrowDownUp className="size-4 shrink-0 text-ink-subtle" aria-hidden />
              <Select aria-label="並び替え" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="sm:w-44">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={FolderSearch}
            title={query ? `「${query}」に一致する案件はありません` : "該当する案件はありません"}
            description={query ? "キーワードを変えるか、ステータスの絞り込みを解除してください。" : "新規案件を作成するとここに表示されます。"}
            action={
              query || filter !== "all" ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    changeFilter("all");
                  }}
                >
                  条件をクリア
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto px-2 py-2 sm:px-3">
            <table className="data-table">
              <thead>
                <tr>
                  <th>案件</th>
                  <th className="hidden md:table-cell">顧客</th>
                  <th className="hidden sm:table-cell">ステータス</th>
                  <th className="hidden lg:table-cell">担当</th>
                  <th className="hidden sm:table-cell">納期</th>
                  <th className="num">金額（税抜）</th>
                  <th className="w-10">
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => {
                  const days = diffDays(today, d.dueDate);
                  const late = days < 0 && ["won", "in_progress"].includes(d.status);
                  const hasInvoice = (invoicesByDeal.get(d.id)?.length ?? 0) > 0;
                  return (
                    <tr key={d.id}>
                      <td className="w-full max-w-0">
                        <Link href={`/deals/${d.id}`} className="block truncate font-medium hover:text-accent">
                          {d.title}
                        </Link>
                        <span className="block truncate text-xs text-ink-subtle">
                          <span className="tabular-nums">{d.code}</span>
                          <span className="md:hidden"> ・ {customerName(d.customerId)}</span>
                        </span>
                        <span className="mt-1 block sm:hidden">
                          <DealStatusBadge status={d.status} />
                        </span>
                      </td>
                      <td className="hidden max-w-[200px] truncate text-ink-muted md:table-cell">{customerName(d.customerId)}</td>
                      <td className="hidden sm:table-cell">
                        <DealStatusBadge status={d.status} />
                      </td>
                      <td className="hidden whitespace-nowrap text-ink-muted lg:table-cell">{d.owner}</td>
                      <td className={cn("hidden whitespace-nowrap tabular-nums sm:table-cell", late ? "font-medium text-danger" : "text-ink-muted")}>
                        {formatDate(d.dueDate)}
                        {late && <span className="sr-only">（納期超過）</span>}
                      </td>
                      <td className="num font-medium">
                        <Money value={dealAmount(d)} />
                      </td>
                      <td className="text-right">
                        <Button
                          size="iconSm"
                          variant="ghost"
                          aria-label={`「${d.title}」を削除`}
                          onClick={() => remove(d)}
                          disabledReason={denyReason("deal.delete") ?? (hasInvoice ? "請求書を発行済みの案件は削除できません" : null)}
                        >
                          {can("deal.delete") && !hasInvoice && <Trash2 className="size-4" aria-hidden />}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && (
          <div className="flex items-center justify-between border-t border-line-soft px-5 py-3 text-xs text-ink-subtle">
            <span className="tabular-nums">{rows.length} 件を表示</span>
            <span>
              合計（税抜） <Money value={total} className="ml-1 text-sm font-semibold text-ink" />
            </span>
          </div>
        )}
      </Card>

      <DealFormModal open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
