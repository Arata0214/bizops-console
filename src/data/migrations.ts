import type { AppData } from "@/domain/types";
import { DEFAULT_COMPANY } from "./company";

export const CURRENT_SCHEMA_VERSION = 3;

export interface StoredDocument {
  schemaVersion: number;
  savedAt: string;
  data: AppData;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- 過去スキーマは型を持たないため any で扱う */
type Migration = (data: any) => any;

/**
 * キー = 移行元バージョン。v(n) → v(n+1) の変換を順番に適用する。
 *  - v1 → v2: 案件の単一金額 `amount` を見積明細 `lineItems` に変換。tasks / activities を追加。
 *  - v2 → v3: 請求書ステータス "unpaid" を "issued" に改名。設定に自社情報 `company` を追加。
 */
export const MIGRATIONS: Record<number, Migration> = {
  1: (data) => ({
    ...data,
    deals: (data.deals ?? []).map((deal: any) => {
      const { amount, ...rest } = deal;
      const lineItems =
        typeof amount === "number" && amount > 0
          ? [{ id: `${deal.id}_li1`, name: `${deal.title} 一式`, quantity: 1, unit: "式", unitPrice: amount }]
          : [];
      return { ...rest, lineItems, tasks: deal.tasks ?? [], activities: deal.activities ?? [] };
    }),
  }),
  2: (data) => ({
    ...data,
    invoices: (data.invoices ?? []).map((inv: any) => ({
      ...inv,
      status: inv.status === "unpaid" ? "issued" : inv.status,
    })),
    settings: { role: data.settings?.role ?? "admin", company: data.settings?.company ?? { ...DEFAULT_COMPANY } },
  }),
};

export class MigrationError extends Error {}

export function migrate(doc: { schemaVersion?: unknown; data?: unknown }): StoredDocument {
  let version = typeof doc.schemaVersion === "number" ? doc.schemaVersion : 1;
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new MigrationError(`未知のスキーマバージョンです: v${version}`);
  }
  let data: any = doc.data;
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new MigrationError(`v${version} からのマイグレーションが定義されていません`);
    data = step(data);
    version += 1;
  }
  assertShape(data);
  return { schemaVersion: version, savedAt: new Date().toISOString(), data };
}

function assertShape(data: any): asserts data is AppData {
  const ok =
    data &&
    Array.isArray(data.customers) &&
    Array.isArray(data.deals) &&
    Array.isArray(data.invoices) &&
    data.settings &&
    typeof data.settings.role === "string";
  if (!ok) throw new MigrationError("保存データの形式が不正です");
}
/* eslint-enable @typescript-eslint/no-explicit-any */
