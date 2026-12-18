"use client";

import { ArrowRight, Building2, ChevronRight, Mail, MapPin, Phone, Plus, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Money } from "@/components/ui/Money";
import { Modal } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { DealStatusBadge } from "@/components/ui/StatusBadge";
import { isConfirmed } from "@/domain/analytics";
import { formatDate } from "@/domain/dates";
import { dealAmount } from "@/domain/deal";
import type { Customer, Deal } from "@/domain/types";
import { useStore } from "@/lib/store";
import { DealFormModal } from "../deals/DealFormModal";
import { CustomerFormModal } from "./CustomerFormModal";

interface Row extends Customer {
  deals: Deal[];
  total: number;
  active: number;
}

export function CustomersView() {
  const { data, denyReason, deleteCustomer } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [dealFor, setDealFor] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const focusId = params.get("focus");

  const rows: Row[] = useMemo(() => {
    const deals = data?.deals ?? [];
    return (data?.customers ?? [])
      .map((c) => {
        const list = deals.filter((d) => d.customerId === c.id).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
        return {
          ...c,
          deals: list,
          total: list.filter((d) => isConfirmed(d.status)).reduce((s, d) => s + dealAmount(d), 0),
          active: list.filter((d) => ["won", "in_progress", "delivered"].includes(d.status)).length,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => [r.name, r.industry, r.contactName, r.contactEmail].some((s) => s.toLowerCase().includes(q)));
  }, [rows, query]);

  const selected = rows.find((r) => r.id === focusId) ?? null;
  const open = (id: string) => router.replace(`${pathname}?focus=${id}`, { scroll: false });
  const close = () => router.replace(pathname, { scroll: false });

  return (
    <>
      <PageHeader
        title="顧客管理"
        description={`${rows.length} 社の取引先を管理しています`}
        actions={
          <Button variant="primary" icon={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)} disabledReason={denyReason("customer.create")}>
            新規顧客
          </Button>
        }
      />
      <Card>
        <div className="border-b border-line-soft p-4">
          <SearchInput label="顧客を検索" value={query} onChange={setQuery} placeholder="会社名・業種・担当者で検索" className="sm:max-w-sm" />
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={query ? `「${query}」に一致する顧客はありません` : "顧客が登録されていません"}
            description={query ? "別のキーワードでお試しください。" : "「新規顧客」から取引先を登録しましょう。"}
          />
        ) : (
          <div className="overflow-x-auto px-2 py-2 sm:px-3">
            <table className="data-table">
              <thead>
                <tr>
                  <th>会社名</th>
                  <th className="hidden md:table-cell">ご担当者</th>
                  <th className="num">案件数</th>
                  <th className="num">累計取引額</th>
                  <th className="w-8">
                    <span className="sr-only">詳細</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="cursor-pointer" onClick={() => open(r.id)}>
                    <td className="w-full max-w-0">
                      <button type="button" onClick={(e) => (e.stopPropagation(), open(r.id))} className="block max-w-full truncate text-left font-medium hover:text-accent">
                        {r.name}
                      </button>
                      <span className="block truncate text-xs text-ink-subtle">{r.industry}</span>
                    </td>
                    <td className="hidden text-ink-muted md:table-cell">
                      {r.contactName}
                      <span className="block text-xs text-ink-subtle">{r.contactEmail}</span>
                    </td>
                    <td className="num">
                      {r.deals.length}
                      {r.active > 0 && <span className="block text-xs text-accent">進行 {r.active}</span>}
                    </td>
                    <td className="num font-medium">
                      <Money value={r.total} />
                    </td>
                    <td className="text-ink-subtle">
                      <ChevronRight className="size-4" aria-hidden />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={selected !== null}
        onClose={close}
        size="lg"
        title={selected?.name ?? ""}
        description={selected ? `${selected.industry} ・ 登録日 ${formatDate(selected.createdAt.slice(0, 10))}` : undefined}
        footer={
          selected && (
            <>
              <Button
                variant="dangerGhost"
                className="mr-auto"
                icon={<Trash2 className="size-4" aria-hidden />}
                disabledReason={denyReason("customer.delete") ?? (selected.deals.length > 0 ? "案件が紐づいている顧客は削除できません" : null)}
                onClick={() => setConfirmDelete(selected)}
              >
                削除
              </Button>
              <Button icon={<Plus className="size-4" aria-hidden />} disabledReason={denyReason("deal.create")} onClick={() => setDealFor(selected.id)}>
                この顧客で案件を作成
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <dl className="grid gap-3 rounded-xl bg-canvas p-4 text-[13px] sm:grid-cols-2">
              <Info icon={UserRound} label="ご担当者" value={`${selected.contactName} 様`} />
              <Info icon={Mail} label="メール" value={selected.contactEmail} />
              <Info icon={Phone} label="電話番号" value={selected.phone} />
              <Info icon={MapPin} label="所在地" value={selected.address || "—"} />
            </dl>
            <div className="grid grid-cols-3 gap-3 text-center">
              <Stat label="案件数" value={`${selected.deals.length}件`} />
              <Stat label="進行中" value={`${selected.active}件`} />
              <Stat label="累計取引額" value={<Money value={selected.total} />} />
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold">紐づく案件</h3>
              {selected.deals.length === 0 ? (
                <p className="rounded-xl bg-canvas px-4 py-6 text-center text-sm text-ink-subtle">まだ案件はありません</p>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {selected.deals.map((d) => (
                    <li key={d.id}>
                      <Link href={`/deals/${d.id}`} className="group flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-hover">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium group-hover:text-accent">{d.title}</p>
                          <p className="text-xs text-ink-subtle tabular-nums">
                            {d.code} ・ 納期 {formatDate(d.dueDate)}
                          </p>
                        </div>
                        <DealStatusBadge status={d.status} />
                        <Money value={dealAmount(d)} className="hidden w-28 text-right text-sm sm:block" />
                        <ArrowRight className="size-4 text-ink-subtle" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <CustomerFormModal open={creating} onClose={() => setCreating(false)} />
      <DealFormModal open={dealFor !== null} defaultCustomerId={dealFor ?? undefined} onClose={() => setDealFor(null)} />
      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="顧客を削除しますか？"
        message={`${confirmDelete?.name ?? ""} を削除します。この操作は取り消せません。`}
        confirmLabel="削除する"
        onConfirm={() => {
          if (!confirmDelete) return;
          deleteCustomer(confirmDelete.id);
          close();
        }}
      />
    </>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex min-w-0 gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-ink-subtle">{label}</dt>
        <dd className="break-words">{value}</dd>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-canvas px-2 py-3">
      <p className="text-xs text-ink-subtle">{label}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums sm:text-base">{value}</p>
    </div>
  );
}
