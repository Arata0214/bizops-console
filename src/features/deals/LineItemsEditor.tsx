"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { inputClass } from "@/components/ui/Field";
import { Money } from "@/components/ui/Money";
import { newId } from "@/domain/ids";
import { calcTotals, lineAmount, TAX_RATE_PERCENT } from "@/domain/money";
import { lineItemSchema } from "@/domain/schemas";
import type { LineItem } from "@/domain/types";

interface Draft {
  id: string;
  name: string;
  quantity: string;
  unit: string;
  unitPrice: string;
}

const toDraft = (li: LineItem): Draft => ({ id: li.id, name: li.name, quantity: String(li.quantity), unit: li.unit, unitPrice: String(li.unitPrice) });
const draftAmount = (d: Draft) => {
  const q = Number(d.quantity);
  const p = Number(d.unitPrice);
  return Number.isFinite(q) && Number.isFinite(p) ? lineAmount({ quantity: q, unitPrice: p }) : 0;
};

export function LineItemsEditor({ items, onSave, lockedReason }: { items: LineItem[]; onSave: (items: LineItem[]) => void; lockedReason: string | null }) {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const editing = drafts !== null;

  const display = editing
    ? drafts.map((d) => ({ quantity: Number(d.quantity) || 0, unitPrice: Number(d.unitPrice) || 0 }))
    : items;
  const totals = calcTotals(display);

  const update = (id: string, key: keyof Draft, value: string) => {
    setDrafts((list) => list?.map((d) => (d.id === id ? { ...d, [key]: value } : d)) ?? null);
    setErrors((e) => ({ ...e, [id]: "" }));
  };

  const addRow = () => setDrafts((list) => [...(list ?? []), { id: newId("li"), name: "", quantity: "1", unit: "式", unitPrice: "" }]);

  const save = () => {
    if (!drafts) return;
    const next: LineItem[] = [];
    const errs: Record<string, string> = {};
    for (const d of drafts) {
      const r = lineItemSchema.safeParse({ ...d, unitPrice: d.unitPrice === "" ? NaN : d.unitPrice });
      if (r.success) next.push({ id: d.id, ...r.data });
      else errs[d.id] = r.error.issues[0]?.message ?? "入力内容を確認してください";
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSave(next);
    setDrafts(null);
  };

  return (
    <Card>
      <CardHeader
        title="見積明細"
        description={`消費税 ${TAX_RATE_PERCENT}%・1円未満切り捨て`}
        action={
          editing ? (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => (setDrafts(null), setErrors({}))}>
                キャンセル
              </Button>
              <Button size="sm" variant="primary" onClick={save}>
                保存
              </Button>
            </div>
          ) : (
            <Button size="sm" icon={<Pencil className="size-3.5" aria-hidden />} onClick={() => setDrafts(items.map(toDraft))} disabledReason={lockedReason}>
              編集
            </Button>
          )
        }
      />
      <div className="overflow-x-auto px-2 sm:px-3">
        <table className="data-table">
          <thead>
            <tr>
              <th className="min-w-[160px]">品目</th>
              <th className="num w-20">数量</th>
              <th className="w-16">単位</th>
              <th className="num w-32">単価</th>
              <th className="num w-32">金額</th>
              {editing && (
                <th className="w-10">
                  <span className="sr-only">削除</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {editing
              ? drafts.map((d, i) => (
                  <tr key={d.id} className="align-top">
                    <td className="py-1.5!">
                      <input aria-label={`${i + 1}行目 品目`} className={cn(inputClass, "h-8", errors[d.id] && "ring-danger")} value={d.name} onChange={(e) => update(d.id, "name", e.target.value)} placeholder="品目名" autoFocus={i === drafts.length - 1 && d.name === ""} />
                      {errors[d.id] && <p className="mt-1 text-xs text-danger">{errors[d.id]}</p>}
                    </td>
                    <td className="py-1.5!">
                      <input aria-label={`${i + 1}行目 数量`} inputMode="decimal" className={cn(inputClass, "h-8 w-20 text-right tabular-nums")} value={d.quantity} onChange={(e) => update(d.id, "quantity", e.target.value)} />
                    </td>
                    <td className="py-1.5!">
                      <input aria-label={`${i + 1}行目 単位`} className={cn(inputClass, "h-8 w-16")} value={d.unit} onChange={(e) => update(d.id, "unit", e.target.value)} />
                    </td>
                    <td className="py-1.5!">
                      <input aria-label={`${i + 1}行目 単価`} inputMode="numeric" className={cn(inputClass, "h-8 w-32 text-right tabular-nums")} value={d.unitPrice} onChange={(e) => update(d.id, "unitPrice", e.target.value)} placeholder="0" />
                    </td>
                    <td className="num pt-3!">
                      <Money value={draftAmount(d)} />
                    </td>
                    <td className="py-1.5!">
                      <Button size="iconSm" variant="dangerGhost" aria-label={`${i + 1}行目を削除`} onClick={() => setDrafts((list) => list?.filter((x) => x.id !== d.id) ?? null)}>
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </td>
                  </tr>
                ))
              : items.map((li) => (
                  <tr key={li.id}>
                    <td>{li.name}</td>
                    <td className="num">{li.quantity.toLocaleString("ja-JP")}</td>
                    <td className="text-ink-muted">{li.unit}</td>
                    <td className="num">
                      <Money value={li.unitPrice} />
                    </td>
                    <td className="num font-medium">
                      <Money value={lineAmount(li)} />
                    </td>
                  </tr>
                ))}
            {!editing && items.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8! text-center text-sm text-ink-subtle">
                  明細がありません。「編集」から品目を追加してください。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {editing && (
        <div className="px-5 pt-2">
          <Button size="sm" variant="ghost" icon={<Plus className="size-4" aria-hidden />} onClick={addRow}>
            品目を追加
          </Button>
        </div>
      )}
      <dl className="mt-2 ml-auto w-full max-w-xs space-y-1.5 px-5 pt-2 pb-5 text-sm">
        <div className="flex justify-between text-ink-muted">
          <dt>小計</dt>
          <dd>
            <Money value={totals.subtotal} />
          </dd>
        </div>
        <div className="flex justify-between text-ink-muted">
          <dt>消費税（{TAX_RATE_PERCENT}%）</dt>
          <dd>
            <Money value={totals.tax} />
          </dd>
        </div>
        <div className="flex justify-between border-t border-line-soft pt-2 text-base font-semibold">
          <dt>合計</dt>
          <dd>
            <Money value={totals.total} />
          </dd>
        </div>
      </dl>
    </Card>
  );
}
