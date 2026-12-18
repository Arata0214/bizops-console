import type { CompanyProfile } from "@/domain/types";

/** 架空の自社（受託制作会社）情報。振込先は明示的なダミー。 */
export const DEFAULT_COMPANY: CompanyProfile = {
  name: "株式会社ソラマド制作所",
  address: "〒150-0000 東京都渋谷区架空町2-14-7 ソラマドビル4F",
  registrationNumber: "T0000000000000",
  bankAccount: "デモ銀行 さくら通支店 普通 0000000 カ）ソラマドセイサクショ",
};

/** 自社の担当者（案件オーナー候補） */
export const OWNERS = ["中嶋 怜", "藤代 航", "樋口 菜摘", "相馬 一輝"] as const;
