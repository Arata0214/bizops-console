import { z } from "zod";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label}を入力してください`)
    .max(max, `${label}は${max}文字以内で入力してください`);

export const dealFormSchema = z.object({
  title: requiredText("案件名", 60),
  customerId: z.string().min(1, "顧客を選択してください"),
  owner: requiredText("担当者", 20),
  amount: z.coerce
    .number({ message: "金額は数値で入力してください" })
    .int("金額は整数で入力してください")
    .min(0, "金額は0円以上で入力してください")
    .max(999_999_999, "金額が大きすぎます"),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "納期を入力してください"),
});
export type DealFormInput = z.input<typeof dealFormSchema>;
export type DealFormValues = z.output<typeof dealFormSchema>;

export const customerFormSchema = z.object({
  name: requiredText("会社名", 60),
  industry: requiredText("業種", 30),
  contactName: requiredText("担当者名", 30),
  contactEmail: z.string().trim().email("メールアドレスの形式が正しくありません"),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{1,4}-?\d{1,4}-?\d{3,4}$/, "電話番号の形式が正しくありません（例: 03-1234-5678）"),
  address: z.string().trim().max(100, "所在地は100文字以内で入力してください"),
});
export type CustomerFormValues = z.output<typeof customerFormSchema>;

export const lineItemSchema = z.object({
  name: requiredText("品目", 50),
  quantity: z.coerce.number().positive("数量は0より大きい値にしてください").max(9999, "数量が大きすぎます"),
  unit: z.string().trim().max(6, "単位は6文字以内"),
  unitPrice: z.coerce.number().int("単価は整数で入力してください").min(0, "単価は0円以上").max(99_999_999, "単価が大きすぎます"),
});

export const companyFormSchema = z.object({
  name: requiredText("会社名", 60),
  address: requiredText("所在地", 100),
  registrationNumber: z.string().trim().regex(/^T\d{13}$/, "登録番号は「T」＋13桁の数字です"),
  bankAccount: requiredText("振込先", 100),
});

/** zod のエラーをフィールド名→メッセージのマップに変換 */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
