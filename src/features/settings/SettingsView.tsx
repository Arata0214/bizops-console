"use client";

import { Check, Database, Minus, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { Field, Input } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { STORAGE_KEY } from "@/data/localStorageRepository";
import { CURRENT_SCHEMA_VERSION } from "@/data/migrations";
import { ACTION_LABEL, PERMISSION_MATRIX, ROLE_DESCRIPTION, ROLE_LABEL, type Action } from "@/domain/permissions";
import { companyFormSchema, fieldErrors } from "@/domain/schemas";
import type { CompanyProfile, Role } from "@/domain/types";
import { DEMO_USERS, useStore } from "@/lib/store";

const ROLES: Role[] = ["admin", "member", "viewer"];

export function SettingsView() {
  const { role, setRole } = useStore();
  return (
    <>
      <PageHeader title="設定" description="ロール・自社情報・デモデータを管理します" />
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-3">
          <Card>
            <CardHeader title="表示ロールの切り替え" description="デモ用の操作です。切り替えるとアプリ全体の権限が即座に反映されます。" />
            <div role="radiogroup" aria-label="ロール" className="grid gap-2 px-5 pb-5">
              {ROLES.map((r) => {
                const active = r === role;
                return (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setRole(r)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl p-3.5 text-left ring-1 transition-colors ring-inset",
                      active ? "bg-accent-soft/60 ring-2 ring-accent" : "ring-line hover:bg-hover",
                    )}
                  >
                    <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full ring-1 ring-inset", active ? "bg-accent ring-accent" : "bg-white ring-zinc-300")}>
                      {active && <span className="size-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-semibold">{ROLE_LABEL[r]}</span>
                        <span className="text-xs text-ink-subtle">
                          {DEMO_USERS[r].name}（{DEMO_USERS[r].title}）
                        </span>
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">{ROLE_DESCRIPTION[r]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
          <CompanyCard />
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <PermissionCard />
          <DataCard />
        </div>
      </div>
    </>
  );
}

function PermissionCard() {
  const { role } = useStore();
  return (
    <Card>
      <CardHeader title="権限マトリクス" description="現在のロールの列を強調表示しています" action={<ShieldCheck className="size-4 text-ink-subtle" aria-hidden />} />
      <div className="overflow-x-auto px-2 pb-3">
        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th>操作</th>
              {ROLES.map((r) => (
                <th key={r} className={cn("text-center!", r === role && "text-ink!")}>
                  {ROLE_LABEL[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(PERMISSION_MATRIX) as Action[]).map((a) => (
              <tr key={a}>
                <td className="py-2! whitespace-nowrap">{ACTION_LABEL[a]}</td>
                {ROLES.map((r) => (
                  <td key={r} className={cn("py-2! text-center", r === role && "bg-accent-soft/50")}>
                    {PERMISSION_MATRIX[a][r] ? <Check className="mx-auto size-4 text-success" aria-label="可" /> : <Minus className="mx-auto size-4 text-zinc-300" aria-label="不可" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function CompanyCard() {
  const { data, denyReason, updateCompany } = useStore();
  const company = data!.settings.company;
  const [values, setValues] = useState<CompanyProfile>(company);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const denied = denyReason("settings.manage");

  useEffect(() => setValues(company), [company]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = companyFormSchema.safeParse(values);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    updateCompany(parsed.data);
  };

  const fields: { key: keyof CompanyProfile; label: string; hint?: string }[] = [
    { key: "name", label: "会社名" },
    { key: "address", label: "所在地" },
    { key: "registrationNumber", label: "適格請求書発行事業者 登録番号", hint: "「T」＋13桁（デモ用のダミー番号）" },
    { key: "bankAccount", label: "振込先" },
  ];
  const dirty = JSON.stringify(values) !== JSON.stringify(company);

  return (
    <Card>
      <CardHeader title="自社情報" description="請求書プレビューの発行元・振込先に反映されます" />
      <form onSubmit={submit} noValidate className="grid gap-4 px-5 pb-5">
        {fields.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint} error={errors[f.key]}>
            {(p) => <Input {...p} value={values[f.key]} disabled={Boolean(denied)} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} />}
          </Field>
        ))}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {denied && <p className="mr-auto text-xs text-warning">{denied}</p>}
          <Button type="submit" variant="primary" icon={<Save className="size-4" aria-hidden />} disabled={!denied && !dirty} disabledReason={denied}>
            保存
          </Button>
        </div>
      </form>
    </Card>
  );
}

function DataCard() {
  const { data, denyReason } = useStore();
  const { requestReset } = useShell();
  const [size, setSize] = useState(0);
  useEffect(() => {
    setSize(new Blob([window.localStorage.getItem(STORAGE_KEY) ?? ""]).size);
  }, [data]);

  return (
    <Card>
      <CardHeader title="データ管理" action={<Database className="size-4 text-ink-subtle" aria-hidden />} />
      <dl className="mx-5 grid grid-cols-2 gap-y-2 rounded-xl bg-canvas p-4 text-[13px]">
        <dt className="text-ink-subtle">保存先</dt>
        <dd className="text-right">ブラウザ（LocalStorage）</dd>
        <dt className="text-ink-subtle">スキーマ</dt>
        <dd className="text-right tabular-nums">v{CURRENT_SCHEMA_VERSION}</dd>
        <dt className="text-ink-subtle">データ量</dt>
        <dd className="text-right tabular-nums">{(size / 1024).toFixed(1)} KB</dd>
        <dt className="text-ink-subtle">件数</dt>
        <dd className="text-right tabular-nums">
          顧客 {data?.customers.length} ・ 案件 {data?.deals.length} ・ 請求 {data?.invoices.length}
        </dd>
      </dl>
      <div className="flex flex-col gap-2 p-5">
        <p className="text-xs leading-relaxed text-ink-muted">今日の日付を基準にデモデータを再生成します。見どころガイドも再表示されます。</p>
        <Button variant="danger" icon={<RotateCcw className="size-4" aria-hidden />} onClick={requestReset} disabledReason={denyReason("settings.manage")} className="self-start">
          デモデータをリセット
        </Button>
        {denyReason("settings.manage") && <p className="text-xs text-ink-subtle">※ 画面上部のデモ帯の「データをリセット」はロールに関係なく利用できます。</p>}
      </div>
    </Card>
  );
}
