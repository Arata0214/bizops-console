"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Overlay";
import { OWNERS } from "@/data/company";
import { addDays } from "@/domain/dates";
import { dealFormSchema, fieldErrors } from "@/domain/schemas";
import { useStore } from "@/lib/store";
import { useToast } from "@/lib/toast";

const FORM_ID = "deal-form";

export function DealFormModal({ open, onClose, defaultCustomerId }: { open: boolean; onClose: () => void; defaultCustomerId?: string }) {
  return open ? <DealForm onClose={onClose} defaultCustomerId={defaultCustomerId} /> : null;
}

function DealForm({ onClose, defaultCustomerId }: { onClose: () => void; defaultCustomerId?: string }) {
  const { data, today, createDeal } = useStore();
  const toast = useToast();
  const router = useRouter();
  const [values, setValues] = useState({
    title: "",
    customerId: defaultCustomerId ?? "",
    owner: OWNERS[0] as string,
    amount: "",
    dueDate: addDays(today, 30),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: "" }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = dealFormSchema.safeParse({ ...values, amount: values.amount === "" ? 0 : values.amount });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    const deal = createDeal(parsed.data);
    if (!deal) return;
    onClose();
    toast({ message: `「${deal.title}」を作成しました`, action: { label: "開く", onClick: () => router.push(`/deals/${deal.id}`) } });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="新規案件を作成"
      description="作成した案件は「商談中」から始まります。見積明細は案件詳細で編集できます。"
      footer={
        <>
          <Button onClick={onClose}>キャンセル</Button>
          <Button variant="primary" type="submit" form={FORM_ID}>
            作成する
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="案件名" required error={errors.title} className="sm:col-span-2">
          {(p) => <Input {...p} data-autofocus value={values.title} onChange={set("title")} placeholder="例）会員サイト リニューアル" />}
        </Field>
        <Field label="顧客" required error={errors.customerId} className="sm:col-span-2">
          {(p) => (
            <Select {...p} value={values.customerId} onChange={set("customerId")}>
              <option value="">選択してください</option>
              {data?.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="自社担当者" required error={errors.owner}>
          {(p) => (
            <Select {...p} value={values.owner} onChange={set("owner")}>
              {OWNERS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="納期" required error={errors.dueDate}>
          {(p) => <Input {...p} type="date" value={values.dueDate} onChange={set("dueDate")} />}
        </Field>
        <Field label="見積金額（税抜・円）" error={errors.amount} hint="入力すると「一式」の明細として登録されます" className="sm:col-span-2">
          {(p) => <Input {...p} inputMode="numeric" value={values.amount} onChange={set("amount")} placeholder="例）1200000" className="tabular-nums" />}
        </Field>
      </form>
    </Modal>
  );
}
