import { describe, expect, it } from "vitest";
import { LocalStorageRepository, MemoryStorage, STORAGE_KEY } from "../localStorageRepository";
import { CURRENT_SCHEMA_VERSION, migrate, MigrationError } from "../migrations";
import { createSeedData } from "../seed";
import { canTransition } from "@/domain/dealStatus";
import { computeKpis, monthlyRevenue } from "@/domain/analytics";
import { invoiceDisplayStatus } from "@/domain/invoice";

const v1Doc = {
  schemaVersion: 1,
  data: {
    customers: [{ id: "c1", name: "株式会社しろがね工務店" }],
    deals: [
      { id: "d1", title: "サイト改修", customerId: "c1", status: "won", amount: 500000 },
      { id: "d2", title: "相談のみ", customerId: "c1", status: "negotiation", amount: 0 },
    ],
    invoices: [{ id: "i1", status: "unpaid" }, { id: "i2", status: "paid" }],
    settings: { role: "member" },
  },
};

describe("ストレージマイグレーション", () => {
  it("v1 → 現行: 金額を見積明細に変換し、請求書ステータスを改名する", () => {
    const doc = migrate(v1Doc);
    expect(doc.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    const [d1, d2] = doc.data.deals;
    expect(d1?.lineItems).toEqual([{ id: "d1_li1", name: "サイト改修 一式", quantity: 1, unit: "式", unitPrice: 500000 }]);
    expect(d1).not.toHaveProperty("amount");
    expect(d1?.tasks).toEqual([]);
    expect(d2?.lineItems).toEqual([]);
    expect(doc.data.invoices.map((i) => i.status)).toEqual(["issued", "paid"]);
    expect(doc.data.settings.role).toBe("member");
    expect(doc.data.settings.company.name).toBeTruthy();
  });

  it("schemaVersion 欠落は v1 とみなす", () => {
    expect(migrate({ data: v1Doc.data }).schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("未来のバージョンや不正な形式は MigrationError", () => {
    expect(() => migrate({ schemaVersion: 99, data: {} })).toThrow(MigrationError);
    expect(() => migrate({ schemaVersion: CURRENT_SCHEMA_VERSION, data: { foo: 1 } })).toThrow(MigrationError);
  });

  it("リポジトリは旧データを読み込むと移行後のデータを書き戻す", async () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(v1Doc));
    const repo = new LocalStorageRepository(storage, () => createSeedData());
    const data = await repo.loadAll();
    expect(data.deals).toHaveLength(2);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  });

  it("破損した JSON はシードデータで再生成する", async () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, "{broken");
    const repo = new LocalStorageRepository(storage, () => createSeedData());
    const data = await repo.loadAll();
    expect(data.deals.length).toBeGreaterThan(10);
  });

  it("保存・削除・リセットが永続化される", async () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage, () => createSeedData());
    const data = await repo.loadAll();
    const target = data.deals[0]!;
    await repo.saveDeal({ ...target, title: "変更後" });
    await repo.deleteDeal(data.deals[1]!.id);
    const reloaded = await new LocalStorageRepository(storage, () => createSeedData()).loadAll();
    expect(reloaded.deals.find((d) => d.id === target.id)?.title).toBe("変更後");
    expect(reloaded.deals).toHaveLength(data.deals.length - 1);
    const reset = await repo.reset();
    expect(reset.deals).toHaveLength(data.deals.length);
  });
});

describe("シードデータ（今日基準の相対日付）", () => {
  for (const today of [new Date(2026, 11, 18), new Date(2027, 0, 1), new Date(2027, 2, 31)]) {
    it(`${today.toDateString()} 基準で整合性が取れている`, () => {
      const data = createSeedData(today);
      const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      // 請求書の発行日・入金日は未来にならない
      for (const inv of data.invoices) {
        expect(inv.issueDate <= iso).toBe(true);
        if (inv.paidAt) expect(inv.paidAt <= iso).toBe(true);
      }
      // 請求済・入金済の案件には請求書がある
      for (const deal of data.deals.filter((d) => d.status === "invoiced" || d.status === "paid")) {
        expect(data.invoices.some((i) => i.dealId === deal.id)).toBe(true);
      }
      // 期限超過の請求と今月の売上見込が存在する
      expect(data.invoices.some((i) => invoiceDisplayStatus(i, iso) === "overdue")).toBe(true);
      expect(computeKpis(data.deals, data.invoices, iso).monthForecast).toBeGreaterThan(0);
      expect(monthlyRevenue(data.deals, iso).every((p) => p.amount > 0)).toBe(true);
      // 納品済みの案件は請求書の発行待ちになっている
      expect(canTransition("delivered", "invoiced", { via: "invoice" }).ok).toBe(true);
    });
  }
});
