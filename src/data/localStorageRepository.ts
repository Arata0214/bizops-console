import type { AppData, Customer, Deal, Invoice, Settings } from "@/domain/types";
import { CURRENT_SCHEMA_VERSION, migrate, type StoredDocument } from "./migrations";
import type { Repository } from "./repository";

export const STORAGE_KEY = "bizops-console:data";

/** window.localStorage と互換のある最小インターフェース（テストではインメモリ実装を注入） */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class LocalStorageRepository implements Repository {
  private cache: AppData | null = null;

  constructor(
    private readonly storage: StorageLike,
    private readonly seed: () => AppData,
    private readonly key: string = STORAGE_KEY,
  ) {}

  async loadAll(): Promise<AppData> {
    return structuredClone(this.read());
  }

  async saveCustomer(customer: Customer) {
    this.mutate((d) => ({ ...d, customers: upsert(d.customers, customer) }));
  }
  async deleteCustomer(id: string) {
    this.mutate((d) => ({ ...d, customers: d.customers.filter((c) => c.id !== id) }));
  }
  async saveDeal(deal: Deal) {
    this.mutate((d) => ({ ...d, deals: upsert(d.deals, deal) }));
  }
  async deleteDeal(id: string) {
    this.mutate((d) => ({ ...d, deals: d.deals.filter((x) => x.id !== id) }));
  }
  async saveInvoice(invoice: Invoice) {
    this.mutate((d) => ({ ...d, invoices: upsert(d.invoices, invoice) }));
  }
  async saveSettings(settings: Settings) {
    this.mutate((d) => ({ ...d, settings }));
  }

  async reset(): Promise<AppData> {
    const data = this.seed();
    this.write(data);
    return structuredClone(data);
  }

  /** 保存データを読み込み、必要ならマイグレーション。壊れていればシードで再生成する */
  private read(): AppData {
    if (this.cache) return this.cache;
    const raw = this.storage.getItem(this.key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<StoredDocument>;
        const doc = migrate(parsed);
        if (parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) this.write(doc.data);
        this.cache = doc.data;
        return doc.data;
      } catch (error) {
        console.warn("[bizops] 保存データを読み込めなかったため初期化します", error);
      }
    }
    const data = this.seed();
    this.write(data);
    return data;
  }

  private mutate(fn: (data: AppData) => AppData) {
    this.write(fn(this.read()));
  }

  private write(data: AppData) {
    this.cache = data;
    const doc: StoredDocument = { schemaVersion: CURRENT_SCHEMA_VERSION, savedAt: new Date().toISOString(), data };
    this.storage.setItem(this.key, JSON.stringify(doc));
  }
}

function upsert<T extends { id: string }>(list: readonly T[], item: T): T[] {
  const index = list.findIndex((x) => x.id === item.id);
  if (index === -1) return [item, ...list];
  const next = list.slice();
  next[index] = item;
  return next;
}

/** テスト・SSR 用のインメモリ Storage */
export class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}
