"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Overlay";
import { InvoiceStatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/domain/dates";
import { invoiceDisplayStatus } from "@/domain/invoice";
import { formatYen, lineAmount, TAX_RATE_PERCENT } from "@/domain/money";
import type { Invoice } from "@/domain/types";
import { useLookups } from "@/lib/lookups";
import { useStore } from "@/lib/store";

/** 印刷時はモーダル以外を非表示にして A4 1 枚で出力する（globals.css の @media print 参照） */
function printInvoice() {
  document.body.classList.add("printing");
  const cleanup = () => {
    document.body.classList.remove("printing");
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
  setTimeout(cleanup, 1000);
}

export function InvoicePreviewModal({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const { data, today } = useStore();
  const { customers } = useLookups();
  if (!invoice || !data) return null;
  const customer = customers.get(invoice.customerId);
  const deal = data.deals.find((d) => d.id === invoice.dealId);
  const company = data.settings.company;
  const status = invoiceDisplayStatus(invoice, today);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          請求書プレビュー <InvoiceStatusBadge status={status} />
        </span>
      }
      description="印刷ボタンからブラウザの印刷ダイアログで PDF 保存もできます"
      rootClassName="print-root"
      className="print-sheet"
      footer={
        <>
          <Button onClick={onClose}>閉じる</Button>
          <Button variant="primary" icon={<Printer className="size-4" aria-hidden />} onClick={printInvoice}>
            印刷する
          </Button>
        </>
      }
    >
      <article className="rounded-xl p-1 text-[13px] text-ink sm:p-4 sm:ring-1 sm:ring-line-soft" aria-label={`請求書 ${invoice.number}`}>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-2xl font-semibold tracking-[0.3em]">請求書</h3>
            <p className="mt-4 border-b border-ink pb-1 text-base font-semibold">{customer?.name ?? "—"} 御中</p>
            {customer && <p className="mt-1 text-xs text-ink-muted">ご担当：{customer.contactName} 様</p>}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs sm:text-right">
            <dt className="text-ink-subtle">請求書番号</dt>
            <dd className="tabular-nums">{invoice.number}</dd>
            <dt className="text-ink-subtle">発行日</dt>
            <dd className="tabular-nums">{formatDate(invoice.issueDate)}</dd>
            <dt className="text-ink-subtle">お支払期限</dt>
            <dd className="font-semibold tabular-nums">{formatDate(invoice.dueDate)}</dd>
          </dl>
        </header>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs text-ink-muted">件名：{deal?.title ?? "—"}</p>
            <p className="mt-1 text-xs text-ink-muted">下記のとおりご請求申し上げます。</p>
            <div className="mt-3 inline-flex items-baseline gap-4 rounded-lg bg-canvas px-4 py-2.5">
              <span className="text-xs font-medium">ご請求金額（税込）</span>
              <span className="text-xl font-semibold tabular-nums">{formatYen(invoice.total)}</span>
            </div>
          </div>
          <div className="text-xs leading-relaxed text-ink-muted sm:text-right">
            <p className="text-sm font-semibold text-ink">{company.name}</p>
            <p>{company.address}</p>
            <p>登録番号：{company.registrationNumber}</p>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-ink text-xs text-ink-muted">
                <th className="py-2 text-left font-medium">品目</th>
                <th className="py-2 text-right font-medium">数量</th>
                <th className="py-2 pl-2 text-left font-medium">単位</th>
                <th className="py-2 text-right font-medium">単価</th>
                <th className="py-2 text-right font-medium">金額</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((li) => (
                <tr key={li.id} className="border-b border-line-soft">
                  <td className="py-2 pr-2">{li.name}</td>
                  <td className="py-2 text-right tabular-nums">{li.quantity.toLocaleString("ja-JP")}</td>
                  <td className="py-2 pl-2">{li.unit}</td>
                  <td className="py-2 text-right tabular-nums">{formatYen(li.unitPrice)}</td>
                  <td className="py-2 text-right tabular-nums">{formatYen(lineAmount(li))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-3 ml-auto w-full max-w-[260px] space-y-1 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-ink-muted">小計</dt>
            <dd className="tabular-nums">{formatYen(invoice.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">消費税（{TAX_RATE_PERCENT}%対象）</dt>
            <dd className="tabular-nums">{formatYen(invoice.tax)}</dd>
          </div>
          <div className="flex justify-between border-t border-ink pt-1.5 font-semibold">
            <dt>合計</dt>
            <dd className="tabular-nums">{formatYen(invoice.total)}</dd>
          </div>
        </dl>

        <div className="mt-6 rounded-lg bg-canvas p-3 text-xs leading-relaxed">
          <p className="font-semibold">お振込先</p>
          <p className="mt-0.5 text-ink-muted">{company.bankAccount}</p>
          <p className="mt-1 text-ink-subtle">※ 振込手数料は貴社にてご負担ください。本書はデモ用のダミー請求書です。</p>
        </div>
        {invoice.paidAt && <p className="mt-3 text-right text-xs font-medium text-success">{formatDate(invoice.paidAt)} 入金確認済</p>}
      </article>
    </Modal>
  );
}
