"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Overlay";
import { customerFormSchema, fieldErrors, type CustomerFormValues } from "@/domain/schemas";
import { useStore } from "@/lib/store";

const FORM_ID = "customer-form";
const EMPTY: CustomerFormValues = { name: "", industry: "", contactName: "", contactEmail: "", phone: "", address: "" };

const FIELDS: { key: keyof CustomerFormValues; label: string; placeholder: string; required?: boolean; type?: string; wide?: boolean; autoComplete?: string }[] = [
  { key: "name", label: "会社名", placeholder: "例）株式会社〇〇", required: true, wide: true, autoComplete: "organization" },
  { key: "industry", label: "業種", placeholder: "例）食品製造", required: true },
  { key: "contactName", label: "ご担当者名", placeholder: "例）佐伯 美咲", required: true },
  { key: "contactEmail", label: "メールアドレス", placeholder: "name@example.jp", required: true, type: "email", autoComplete: "email" },
  { key: "phone", label: "電話番号", placeholder: "03-1234-5678", required: true, type: "tel", autoComplete: "tel" },
  { key: "address", label: "所在地", placeholder: "例）東京都〇〇区〇〇 1-2-3", wide: true },
];

export function CustomerFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <CustomerForm onClose={onClose} /> : null;
}

function CustomerForm({ onClose }: { onClose: () => void }) {
  const { createCustomer } = useStore();
  const [values, setValues] = useState<CustomerFormValues>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = customerFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    if (createCustomer(parsed.data)) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="新規顧客を登録"
      footer={
        <>
          <Button onClick={onClose}>キャンセル</Button>
          <Button variant="primary" type="submit" form={FORM_ID}>
            登録する
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f, i) => (
          <Field key={f.key} label={f.label} required={f.required} error={errors[f.key]} className={f.wide ? "sm:col-span-2" : undefined}>
            {(p) => (
              <Input
                {...p}
                data-autofocus={i === 0 ? true : undefined}
                type={f.type ?? "text"}
                autoComplete={f.autoComplete}
                value={values[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => {
                  setValues((v) => ({ ...v, [f.key]: e.target.value }));
                  if (errors[f.key]) setErrors((er) => ({ ...er, [f.key]: "" }));
                }}
              />
            )}
          </Field>
        ))}
      </form>
    </Modal>
  );
}
