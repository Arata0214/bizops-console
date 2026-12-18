import type { Role } from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  admin: "管理者",
  member: "担当者",
  viewer: "閲覧のみ",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  admin: "全機能を利用可能。入金消込・顧客削除・自社情報の変更ができる経理/責任者向け",
  member: "案件・見積・請求書発行など日常業務を担当。顧客削除と設定変更は不可",
  viewer: "参照とCSV出力のみ。経営層や外部パートナー向け",
};

export type Action =
  | "deal.create"
  | "deal.edit"
  | "deal.delete"
  | "deal.transition"
  | "customer.create"
  | "customer.edit"
  | "customer.delete"
  | "invoice.issue"
  | "invoice.markPaid"
  | "data.export"
  | "settings.manage";

export const ACTION_LABEL: Record<Action, string> = {
  "deal.create": "案件の作成",
  "deal.edit": "案件・見積・タスクの編集",
  "deal.delete": "案件の削除",
  "deal.transition": "ステータス変更",
  "customer.create": "顧客の登録",
  "customer.edit": "顧客の編集",
  "customer.delete": "顧客の削除",
  "invoice.issue": "請求書の発行",
  "invoice.markPaid": "入金消込",
  "data.export": "CSV出力",
  "settings.manage": "自社情報・データ管理",
};

export const PERMISSION_MATRIX: Record<Action, Record<Role, boolean>> = {
  "deal.create": { admin: true, member: true, viewer: false },
  "deal.edit": { admin: true, member: true, viewer: false },
  "deal.delete": { admin: true, member: true, viewer: false },
  "deal.transition": { admin: true, member: true, viewer: false },
  "customer.create": { admin: true, member: true, viewer: false },
  "customer.edit": { admin: true, member: true, viewer: false },
  "customer.delete": { admin: true, member: false, viewer: false },
  "invoice.issue": { admin: true, member: true, viewer: false },
  "invoice.markPaid": { admin: true, member: false, viewer: false },
  "data.export": { admin: true, member: true, viewer: true },
  "settings.manage": { admin: true, member: false, viewer: false },
};

export function can(role: Role, action: Action): boolean {
  return PERMISSION_MATRIX[action][role];
}

/** 権限がない場合の理由文（権限があれば null） */
export function denyReason(role: Role, action: Action): string | null {
  if (can(role, action)) return null;
  if (role === "viewer") return `閲覧のみのロールでは「${ACTION_LABEL[action]}」はできません`;
  return `「${ACTION_LABEL[action]}」は管理者のみ実行できます`;
}
