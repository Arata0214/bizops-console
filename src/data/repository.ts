import type { AppData, Customer, Deal, Invoice, Settings } from "@/domain/types";

/**
 * 永続化の抽象。UI は本インターフェースにのみ依存するため、
 * LocalStorageRepository を HttpRepository（REST）や Server Actions + DB 実装へ
 * 差し替えても画面側の変更は不要。
 * すべて Promise を返すのは、ネットワーク越しの実装を前提にしているため。
 */
export interface Repository {
  loadAll(): Promise<AppData>;
  saveCustomer(customer: Customer): Promise<void>;
  deleteCustomer(id: string): Promise<void>;
  saveDeal(deal: Deal): Promise<void>;
  deleteDeal(id: string): Promise<void>;
  saveInvoice(invoice: Invoice): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  /** デモデータへ初期化 */
  reset(): Promise<AppData>;
}
