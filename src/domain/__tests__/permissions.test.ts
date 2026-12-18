import { describe, expect, it } from "vitest";
import { can, denyReason, PERMISSION_MATRIX } from "../permissions";

describe("ロール別権限", () => {
  it("閲覧のみは CSV 出力以外の操作ができない", () => {
    for (const action of Object.keys(PERMISSION_MATRIX) as (keyof typeof PERMISSION_MATRIX)[]) {
      expect(can("viewer", action)).toBe(action === "data.export");
    }
  });
  it("担当者は顧客削除・入金消込・設定変更ができない", () => {
    expect(can("member", "deal.create")).toBe(true);
    expect(can("member", "customer.delete")).toBe(false);
    expect(can("member", "invoice.markPaid")).toBe(false);
    expect(can("member", "settings.manage")).toBe(false);
  });
  it("拒否理由を返す", () => {
    expect(denyReason("admin", "customer.delete")).toBeNull();
    expect(denyReason("viewer", "deal.create")).toContain("閲覧のみ");
    expect(denyReason("member", "customer.delete")).toContain("管理者のみ");
  });
});
