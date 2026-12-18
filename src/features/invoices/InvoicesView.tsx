"use client";

import { CheckCircle2, Download, Eye, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/EmptyState";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { InvoiceStatusBadge } from "@/components/ui/StatusBadge";
import { toCsv } from "@/domain/csv";
import { formatDate, relativeDays } from "@/domain/dates";
import { INVOICE_STATUS_LABEL, invoiceDisplayStatus } from "@/domain/invoice";
import { formatYen } from "@/domain/money";
import type { Invoice, InvoiceDisplayStatus } from "@/domain/types";
import { downloadText } from "@/lib/download";
import { useLookups } from "@/lib/lookups";
import { useStore } from "@/lib/store";
import { useToast } from "@/lib/toast";
import { InvoicePreviewModal } from "./InvoicePreviewModal";

type Filter = "all" | InvoiceDisplayStatus;
type Row = Invoice & { display: InvoiceDisplayStatus; dealTitle: string; customer: string };

export function InvoicesView() {
  const { data, today, denyReason, markPaid } = useStore();
  const { customerName } = useLookups();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Invoice | null>(null);

  const all: Row[] = useMemo(() => {
    const deals = new Map((data?.deals ?? []).map((d) => [d.id, d.title]));
    return (data?.invoices ?? [])
      .map((i) => ({ ...i, display: invoiceDisplayStatus(i, today), dealTitle: deals.get(i.dealId) ?? "（削除された案件）", customer: customerName(i.customerId) }))
      .sort((a, b) => {
        // 未入金（期限が近い順）→ 入金済（新しい順）
        if ((a.status === "paid") !== (b.status === "paid")) return a.status === "paid" ? 1 : -1;
        return a.status === "paid" ? b.issueDate.localeCompare(a.issueDate) : a.dueDate.localeCompare(b.dueDate);
      });
  }, [data, today, customerName]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((r) => {
      if (filter !== "all" && r.display !== filter) return false;
      return !q || [r.number, r.customer, r.dealTitle].some((s) => s.toLowerCase().includes(q));
    });
  }, [all, filter, query]);

  const count = (f: InvoiceDisplayStatus) => all.filter((r) => r.display === f).length;
  const sum = (f: InvoiceDisplayStatus) => all.filter((r) => r.display === f).reduce((s, r) => s + r.total, 0);
  const payDenied = denyReason("invoice.markPaid");

  const exportCsv = () => {
    const csv = toCsv<Row>(rows, [
      { header: "請求書番号", value: (r) => r.number },
      { header: "顧客", value: (r) => r.customer },
      { header: "案件", value: (r) => r.dealTitle },
      { header: "発行日", value: (r) => r.issueDate },
      { header: "支払期限", value: (r) => r.dueDate },
      { header: "ステータス", value: (r) => INVOICE_STATUS_LABEL[r.display] },
      { header: "小計", value: (r) => r.subtotal },
      { header: "消費税", value: (r) => r.tax },
      { header: "合計", value: (r) => r.total },
      { header: "入金日", value: (r) => r.paidAt ?? "" },
    ]);
    downloadText(`invoices_${today.replace(/-/g, "")}.csv`, csv);
    toast({ message: `${rows.length}件の請求書を CSV に出力しました` });
  };

  return (
    <>
      <PageHeader
        title="請求管理"
        description="発行済み請求書の入金状況を管理し、ワンクリックで消込できます"
        actions={
          <Button icon={<Download className="size-4" aria-hidden />} onClick={exportCsv} disabled={rows.length === 0} disabledReason={denyReason("data.export")}>
            CSV出力
          </Button>
        }
      />

      <section aria-label="請求サマリー" className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(["issued", "overdue", "paid"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(filter === s ? "all" : s)}
            aria-pressed={filter === s}
            className={cn("rounded-2xl bg-white p-4 text-left shadow-card transition-shadow hover:shadow-pop", filter === s && "ring-2 ring-accent")}
          >
            <div className="flex items-center justify-between">
              <InvoiceStatusBadge status={s} />
              <span className="text-xs text-ink-subtle tabular-nums">{count(s)}件</span>
            </div>
            <p className={cn("mt-2 text-xl font-semibold tabular-nums", s === "overdue" && count(s) > 0 && "text-danger")}>{formatYen(sum(s))}</p>
          </button>
        ))}
      </section>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line-soft p-4 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedTabs
            label="請求ステータスで絞り込み"
            value={filter}
            onChange={setFilter}
            segments={[
              { value: "all", label: "すべて", count: all.length },
              { value: "issued", label: "請求済", count: count("issued") },
              { value: "overdue", label: "期限超過", count: count("overdue") },
              { value: "paid", label: "入金済", count: count("paid") },
            ]}
          />
          <SearchInput label="請求書を検索" value={query} onChange={setQuery} placeholder="番号・顧客・案件で検索" className="lg:w-72" />
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={ReceiptText} title="該当する請求書はありません" description={filter === "overdue" ? "期限超過の請求はありません。" : "案件詳細の「見積から請求書を作成」で発行できます。"} />
        ) : (
          <div className="overflow-x-auto px-2 py-2 sm:px-3">
            <table className="data-table">
              <thead>
                <tr>
                  <th>請求書</th>
                  <th className="hidden xl:table-cell">案件</th>
                  <th className="hidden sm:table-cell">支払期限</th>
                  <th className="hidden sm:table-cell">状態</th>
                  <th className="num">請求額（税込）</th>
                  <th className="text-right">
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="w-full max-w-0">
                      <span className="block truncate font-medium">{r.customer}</span>
                      <span className="block truncate text-xs text-ink-subtle tabular-nums">
                        {r.number}
                        <span className="sm:hidden"> ・ 期限 {formatDate(r.dueDate).slice(5)}</span>
                        <span className="hidden sm:inline xl:hidden"> ・ {r.dealTitle}</span>
                      </span>
                      <span className="mt-1 block sm:hidden">
                        <InvoiceStatusBadge status={r.display} />
                      </span>
                    </td>
                    <td className="hidden max-w-[240px] xl:table-cell">
                      <Link href={`/deals/${r.dealId}`} className="block truncate text-ink-muted hover:text-accent">
                        {r.dealTitle}
                      </Link>
                    </td>
                    <td className="hidden whitespace-nowrap sm:table-cell">
                      <span className="tabular-nums">{formatDate(r.dueDate)}</span>
                      <span className={cn("block text-xs", r.display === "overdue" ? "font-medium text-danger" : "text-ink-subtle")}>
                        {r.paidAt ? `入金 ${formatDate(r.paidAt)}` : relativeDays(today, r.dueDate)}
                      </span>
                    </td>
                    <td className="hidden sm:table-cell">
                      <InvoiceStatusBadge status={r.display} />
                    </td>
                    <td className="num font-medium">
                      <Money value={r.total} />
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" icon={<Eye className="size-4" aria-hidden />} onClick={() => setPreview(r)} aria-label={`${r.number} をプレビュー`}>
                          <span className="hidden lg:inline">プレビュー</span>
                        </Button>
                        {r.status !== "paid" && (
                          <Button size="sm" icon={<CheckCircle2 className="size-4" aria-hidden />} disabledReason={payDenied} onClick={() => markPaid(r.id)} title={payDenied ? undefined : `本日付で入金済にし、案件へ連携します`}>
                            <span className="hidden sm:inline">入金消込</span>
                            <span className="sm:hidden">消込</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <InvoicePreviewModal invoice={preview} onClose={() => setPreview(null)} />
    </>
  );
}
