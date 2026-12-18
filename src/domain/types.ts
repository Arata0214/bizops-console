/**
 * ドメインエンティティ定義。
 * UI・永続化層から独立させ、REST/DB 実装へ差し替えても型を共有できるようにしている。
 */

export type ISODate = string; // "YYYY-MM-DD"
export type ISODateTime = string; // ISO 8601

export const DEAL_STATUSES = [
  "negotiation",
  "won",
  "in_progress",
  "delivered",
  "invoiced",
  "paid",
] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export type Role = "admin" | "member" | "viewer";

export interface Customer {
  id: string;
  name: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  address: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface LineItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface DealTask {
  id: string;
  title: string;
  done: boolean;
  createdAt: ISODateTime;
}

export type ActivityKind = "status" | "invoice" | "payment" | "note" | "created";

export interface Activity {
  id: string;
  kind: ActivityKind;
  message: string;
  actor: string;
  at: ISODateTime;
}

export interface Deal {
  id: string;
  code: string;
  title: string;
  customerId: string;
  owner: string;
  status: DealStatus;
  dueDate: ISODate;
  lineItems: LineItem[];
  tasks: DealTask[];
  activities: Activity[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** 永続化される請求書ステータス。「期限超過」は issued と支払期限から導出する。 */
export type InvoiceStatus = "issued" | "paid";
export type InvoiceDisplayStatus = "issued" | "overdue" | "paid";

export interface Invoice {
  id: string;
  number: string;
  dealId: string;
  customerId: string;
  issueDate: ISODate;
  dueDate: ISODate;
  lineItems: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: InvoiceStatus;
  paidAt?: ISODate;
}

export interface CompanyProfile {
  name: string;
  address: string;
  registrationNumber: string;
  bankAccount: string;
}

export interface Settings {
  role: Role;
  company: CompanyProfile;
}

export interface AppData {
  customers: Customer[];
  deals: Deal[];
  invoices: Invoice[];
  settings: Settings;
}
