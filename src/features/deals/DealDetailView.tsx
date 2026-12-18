"use client";

import { ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, FileSearch, Mail, Phone, ReceiptText, Trash2, Undo2, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Money } from "@/components/ui/Money";
import { DealStatusBadge, InvoiceStatusBadge } from "@/components/ui/StatusBadge";
import { diffDays, formatDate, relativeDays } from "@/domain/dates";
import { DEAL_STATUS_LABEL, transitionOptions } from "@/domain/dealStatus";
import { canIssueInvoice, invoiceDisplayStatus } from "@/domain/invoice";
import { calcTotals } from "@/domain/money";
import type { Invoice } from "@/domain/types";
import { useShell } from "@/components/layout/AppShell";
import { useLookups } from "@/lib/lookups";
import { useStore } from "@/lib/store";
import { useToast } from "@/lib/toast";
import { InvoicePreviewModal } from "../invoices/InvoicePreviewModal";
import { ActivityLog } from "./ActivityLog";
import { LineItemsEditor } from "./LineItemsEditor";
import { StatusStepper } from "./StatusStepper";
import { TaskList } from "./TaskList";

export function DealDetailView({ id }: { id: string }) {
  const { data, today, denyReason, updateDeal, transition, issueInvoice, addNote, deleteDeal, restoreDeal } = useStore();
  const { customers, invoicesByDeal } = useLookups();
  const { openSpec } = useShell();
  const toast = useToast();
  const router = useRouter();
  const [preview, setPreview] = useState<Invoice | null>(null);
  const [confirmIssue, setConfirmIssue] = useState(false);

  const deal = data?.deals.find((d) => d.id === id);
  if (!deal) {
    return (
      <Card>
        <EmptyState
          icon={FileSearch}
          title="案件が見つかりません"
          description="削除されたか、URL が正しくない可能性があります。"
          action={
            <Link href="/deals" className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white">
              案件一覧へ戻る
            </Link>
          }
        />
      </Card>
    );
  }

  const customer = customers.get(deal.customerId);
  const invoices = invoicesByDeal.get(deal.id) ?? [];
  const totals = calcTotals(deal.lineItems);
  const editDenied = denyReason("deal.edit");
  const transitionDenied = denyReason("deal.transition");
  const estimateLocked = editDenied ?? (invoices.length > 0 ? "請求書の発行後は見積明細を編集できません（請求書は発行時点の明細を保持します）" : null);
  const issueCheck = canIssueInvoice(deal, data?.invoices ?? []);
  const issueDenied = denyReason("invoice.issue") ?? (issueCheck.ok ? null : issueCheck.reason);
  const options = transitionOptions(deal);
  const days = diffDays(today, deal.dueDate);

  const remove = () => {
    const removed = deleteDeal(deal.id);
    if (!removed) return;
    router.push("/deals");
    toast({ message: `「${removed.title}」を削除しました`, action: { label: "元に戻す", onClick: () => restoreDeal(removed) } });
  };

  return (
    <>
      <Link href="/deals" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-subtle hover:text-ink">
        <ChevronLeft className="size-3.5" aria-hidden />
        案件一覧
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
              <span className="tabular-nums">{deal.code}</span>
              <DealStatusBadge status={deal.status} />
            </div>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">{deal.title}</h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-muted">
              <span>{customer?.name ?? "（削除された顧客）"}</span>
              <span className="inline-flex items-center gap-1">
                <UserRound className="size-3.5" aria-hidden />
                {deal.owner}
              </span>
              <span className={cn("inline-flex items-center gap-1 tabular-nums", days < 0 && ["won", "in_progress"].includes(deal.status) && "font-medium text-danger")}>
                <CalendarDays className="size-3.5" aria-hidden />
                納期 {formatDate(deal.dueDate)}（{relativeDays(today, deal.dueDate)}）
              </span>
            </div>
          </div>
          <div className="shrink-0 lg:text-right">
            <p className="text-xs text-ink-subtle">見積金額（税込）</p>
            <Money value={totals.total} className="text-2xl font-semibold" />
            <p className="text-xs text-ink-subtle tabular-nums">
              税抜 <Money value={totals.subtotal} />
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-canvas p-4">
          <StatusStepper status={deal.status} />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink-subtle">
              {options.length === 0 ? (
                "入金済のため、これ以上のステータス変更はありません。"
              ) : (
                <>
                  遷移ルールは{" "}
                  <button type="button" className="font-medium text-accent hover:underline" onClick={() => openSpec("states")}>
                    ステータス遷移図
                  </button>{" "}
                  を参照。定義外の遷移はドメイン層で拒否されます。
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {options
                .slice()
                .sort((a, b) => Number(a.direction === "forward") - Number(b.direction === "forward"))
                .map((o) => (
                  <Button
                    key={o.to}
                    variant={o.direction === "forward" ? "primary" : "secondary"}
                    icon={o.direction === "forward" ? <ArrowRight className="size-4" aria-hidden /> : <Undo2 className="size-4" aria-hidden />}
                    disabledReason={transitionDenied ?? (o.check.ok ? null : o.check.reason)}
                    onClick={() => transition(deal.id, o.to)}
                  >
                    {o.direction === "forward" ? `「${DEAL_STATUS_LABEL[o.to]}」へ進める` : `「${DEAL_STATUS_LABEL[o.to]}」へ戻す`}
                  </Button>
                ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <LineItemsEditor items={deal.lineItems} lockedReason={estimateLocked} onSave={(lineItems) => updateDeal({ ...deal, lineItems })} />

          <Card>
            <CardHeader title="請求" description="見積明細を引き継いで請求書を発行します（支払期限：翌月末）" />
            <div className="px-5 pb-5">
              {invoices.length > 0 ? (
                <ul className="space-y-2">
                  {invoices.map((inv) => (
                    <li key={inv.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-canvas px-4 py-3">
                      <ReceiptText className="size-4 text-ink-subtle" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium tabular-nums">{inv.number}</p>
                        <p className="text-xs text-ink-subtle tabular-nums">
                          発行 {formatDate(inv.issueDate)} ・ 期限 {formatDate(inv.dueDate)}
                          {inv.paidAt && ` ・ 入金 ${formatDate(inv.paidAt)}`}
                        </p>
                      </div>
                      <InvoiceStatusBadge status={invoiceDisplayStatus(inv, today)} />
                      <Money value={inv.total} className="text-sm font-semibold" />
                      <Button size="sm" onClick={() => setPreview(inv)}>
                        プレビュー
                      </Button>
                    </li>
                  ))}
                  <li className="pt-1 text-right">
                    <Link href="/invoices" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                      請求管理で入金消込する <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </li>
                </ul>
              ) : (
                <div className="flex flex-col gap-3 rounded-xl bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[13px] text-ink-muted">
                    {issueCheck.ok ? (
                      <>
                        請求額 <Money value={totals.total} className="font-semibold text-ink" />（税込）で請求書を発行できます。
                      </>
                    ) : (
                      issueCheck.reason
                    )}
                  </p>
                  <Button variant="primary" icon={<ReceiptText className="size-4" aria-hidden />} disabledReason={issueDenied} onClick={() => setConfirmIssue(true)}>
                    見積から請求書を作成
                  </Button>
                </div>
              )}
            </div>
          </Card>

          <TaskList tasks={deal.tasks} lockedReason={editDenied} onChange={(tasks) => updateDeal({ ...deal, tasks })} />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title="顧客情報" />
            {customer ? (
              <dl className="space-y-2.5 px-5 pb-5 text-[13px]">
                <div>
                  <dt className="text-xs text-ink-subtle">会社名</dt>
                  <dd className="font-medium">{customer.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-subtle">ご担当者</dt>
                  <dd>{customer.contactName} 様</dd>
                </div>
                <div className="flex items-center gap-1.5 text-ink-muted">
                  <Mail className="size-3.5 shrink-0" aria-hidden />
                  <dd className="truncate">{customer.contactEmail}</dd>
                </div>
                <div className="flex items-center gap-1.5 text-ink-muted">
                  <Phone className="size-3.5 shrink-0" aria-hidden />
                  <dd className="tabular-nums">{customer.phone}</dd>
                </div>
                <div className="pt-1">
                  <Link href={`/customers?focus=${customer.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    顧客の取引履歴を見る <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              </dl>
            ) : (
              <p className="px-5 pb-5 text-sm text-ink-subtle">顧客情報がありません</p>
            )}
          </Card>

          <ActivityLog activities={deal.activities} lockedReason={editDenied} onAddNote={(text) => addNote(deal.id, text)} />

          <div className="flex justify-between gap-2">
            <Link href="/deals" className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm text-ink-muted hover:bg-hover">
              <ArrowLeft className="size-4" aria-hidden />
              一覧へ
            </Link>
            <Button
              variant="dangerGhost"
              icon={<Trash2 className="size-4" aria-hidden />}
              onClick={remove}
              disabledReason={denyReason("deal.delete") ?? (invoices.length ? "請求書を発行済みの案件は削除できません" : null)}
            >
              案件を削除
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmIssue}
        onClose={() => setConfirmIssue(false)}
        tone="primary"
        title="請求書を発行しますか？"
        message={`見積明細 ${deal.lineItems.length} 件を引き継いで請求書を発行し、案件を「請求済」に進めます。発行後は見積明細を編集できません。`}
        confirmLabel="発行する"
        onConfirm={() => {
          const inv = issueInvoice(deal.id);
          if (inv) setPreview(inv);
        }}
      />
      <InvoicePreviewModal invoice={preview} onClose={() => setPreview(null)} />
    </>
  );
}
