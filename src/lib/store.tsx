"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LocalStorageRepository } from "@/data/localStorageRepository";
import type { Repository } from "@/data/repository";
import { createSeedData } from "@/data/seed";
import { toISODate } from "@/domain/dates";
import { issueInvoiceForDeal, recordPayment, transitionDeal, withActivity, type Meta } from "@/domain/deal";
import { DomainError } from "@/domain/errors";
import { newId } from "@/domain/ids";
import { can, denyReason, type Action } from "@/domain/permissions";
import type { CustomerFormValues, DealFormValues } from "@/domain/schemas";
import type { AppData, CompanyProfile, Customer, Deal, DealStatus, Invoice, ISODate, Role } from "@/domain/types";
import { useToast } from "./toast";

const GUIDE_KEY = "bizops-console:guide-dismissed";

/** ロールごとのデモ用ログインユーザー（架空） */
export const DEMO_USERS: Record<Role, { name: string; title: string }> = {
  admin: { name: "相馬 一輝", title: "経理・責任者" },
  member: { name: "樋口 菜摘", title: "ディレクター" },
  viewer: { name: "大庭 静香", title: "役員" },
};

interface Store {
  data: AppData | null;
  today: ISODate;
  role: Role;
  can: (action: Action) => boolean;
  denyReason: (action: Action) => string | null;
  setRole: (role: Role) => void;
  createDeal: (values: DealFormValues) => Deal | null;
  updateDeal: (deal: Deal) => void;
  transition: (dealId: string, to: DealStatus) => void;
  deleteDeal: (dealId: string) => Deal | null;
  restoreDeal: (deal: Deal) => void;
  addNote: (dealId: string, text: string) => void;
  issueInvoice: (dealId: string) => Invoice | null;
  markPaid: (invoiceId: string) => void;
  createCustomer: (values: CustomerFormValues) => Customer | null;
  deleteCustomer: (id: string) => void;
  updateCompany: (company: CompanyProfile) => void;
  resetData: () => Promise<void>;
  guideVisible: boolean;
  dismissGuide: () => void;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function StoreProvider({ children, repository }: { children: ReactNode; repository?: Repository }) {
  const toast = useToast();
  const repoRef = useRef<Repository | null>(repository ?? null);
  const [data, setData] = useState<AppData | null>(null);
  const [today, setToday] = useState<ISODate>("");
  const [guideVisible, setGuideVisible] = useState(false);
  const dataRef = useRef<AppData | null>(null);
  dataRef.current = data;

  useEffect(() => {
    repoRef.current ??= new LocalStorageRepository(window.localStorage, () => createSeedData());
    setToday(toISODate(new Date()));
    setGuideVisible(window.localStorage.getItem(GUIDE_KEY) !== "1");
    void repoRef.current.loadAll().then(setData);
  }, []);

  const repo = () => repoRef.current!;
  const role: Role = data?.settings.role ?? "admin";

  /** 共通ガード: 権限チェックとドメインエラーのトースト化 */
  const run = useCallback(
    <T,>(action: Action | null, fn: (current: AppData) => T): T | null => {
      const current = dataRef.current;
      if (!current) return null;
      const reason = action ? denyReason(current.settings.role, action) : null;
      if (reason) {
        toast({ message: reason, tone: "error" });
        return null;
      }
      try {
        return fn(current);
      } catch (error) {
        if (error instanceof DomainError) {
          toast({ message: error.message, tone: "error" });
          return null;
        }
        throw error;
      }
    },
    [toast],
  );

  const commit = useCallback((next: AppData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const meta = useCallback(
    (current: AppData): Meta => ({
      actor: DEMO_USERS[current.settings.role].name,
      now: new Date().toISOString(),
      newId: () => newId("a"),
    }),
    [],
  );

  const replaceDeal = (current: AppData, deal: Deal): AppData => ({
    ...current,
    deals: current.deals.map((d) => (d.id === deal.id ? deal : d)),
  });

  const store = useMemo<Store>(() => {
    return {
      data,
      today,
      role,
      can: (action) => can(role, action),
      denyReason: (action) => denyReason(role, action),

      setRole: (next) => {
        const current = dataRef.current;
        if (!current) return;
        const settings = { ...current.settings, role: next };
        commit({ ...current, settings });
        void repo().saveSettings(settings);
      },

      createDeal: (values) =>
        run("deal.create", (current) => {
          const m = meta(current);
          const id = newId("d");
          const seq = String(current.deals.length + 1).padStart(3, "0");
          const deal: Deal = {
            id,
            code: `PJ-${today.slice(2, 4)}${today.slice(5, 7)}-${seq}`,
            title: values.title,
            customerId: values.customerId,
            owner: values.owner,
            status: "negotiation",
            dueDate: values.dueDate,
            lineItems:
              values.amount > 0
                ? [{ id: newId("li"), name: `${values.title} 一式`, quantity: 1, unit: "式", unitPrice: values.amount }]
                : [],
            tasks: [],
            activities: [{ id: newId("a"), kind: "created", message: "案件を作成", actor: m.actor, at: m.now }],
            createdAt: m.now,
            updatedAt: m.now,
          };
          commit({ ...current, deals: [deal, ...current.deals] });
          void repo().saveDeal(deal);
          return deal;
        }),

      updateDeal: (deal) => {
        run("deal.edit", (current) => {
          const next = { ...deal, updatedAt: new Date().toISOString() };
          commit(replaceDeal(current, next));
          void repo().saveDeal(next);
        });
      },

      transition: (dealId, to) => {
        run("deal.transition", (current) => {
          const deal = current.deals.find((d) => d.id === dealId);
          if (!deal) throw new DomainError("案件が見つかりません");
          const next = transitionDeal(deal, to, meta(current));
          commit(replaceDeal(current, next));
          void repo().saveDeal(next);
          toast({ message: `「${deal.title}」のステータスを更新しました` });
        });
      },

      deleteDeal: (dealId) =>
        run("deal.delete", (current) => {
          const deal = current.deals.find((d) => d.id === dealId);
          if (!deal) throw new DomainError("案件が見つかりません");
          if (current.invoices.some((i) => i.dealId === dealId)) {
            throw new DomainError("請求書を発行済みの案件は削除できません");
          }
          commit({ ...current, deals: current.deals.filter((d) => d.id !== dealId) });
          void repo().deleteDeal(dealId);
          return deal;
        }),

      restoreDeal: (deal) => {
        const current = dataRef.current;
        if (!current || current.deals.some((d) => d.id === deal.id)) return;
        commit({ ...current, deals: [deal, ...current.deals] });
        void repo().saveDeal(deal);
      },

      addNote: (dealId, text) => {
        run("deal.edit", (current) => {
          const deal = current.deals.find((d) => d.id === dealId);
          if (!deal) return;
          const next = withActivity(deal, "note", text, meta(current));
          commit(replaceDeal(current, next));
          void repo().saveDeal(next);
        });
      },

      issueInvoice: (dealId) =>
        run("invoice.issue", (current) => {
          const deal = current.deals.find((d) => d.id === dealId);
          if (!deal) throw new DomainError("案件が見つかりません");
          const m = { ...meta(current), newId: () => newId("inv") };
          const result = issueInvoiceForDeal(deal, current.invoices, today, m);
          commit({ ...replaceDeal(current, result.deal), invoices: [result.invoice, ...current.invoices] });
          void repo().saveInvoice(result.invoice);
          void repo().saveDeal(result.deal);
          toast({ message: `請求書 ${result.invoice.number} を発行しました` });
          return result.invoice;
        }),

      markPaid: (invoiceId) => {
        run("invoice.markPaid", (current) => {
          const invoice = current.invoices.find((i) => i.id === invoiceId);
          if (!invoice) throw new DomainError("請求書が見つかりません");
          const deal = current.deals.find((d) => d.id === invoice.dealId);
          const result = recordPayment(invoice, deal, current.invoices, today, meta(current));
          let next: AppData = { ...current, invoices: current.invoices.map((i) => (i.id === invoiceId ? result.invoice : i)) };
          if (result.deal) next = replaceDeal(next, result.deal);
          commit(next);
          void repo().saveInvoice(result.invoice);
          if (result.deal) void repo().saveDeal(result.deal);
          toast({
            message:
              result.deal?.status === "paid"
                ? `${invoice.number} を入金消込し、案件を「入金済」にしました`
                : `${invoice.number} を入金消込しました`,
          });
        });
      },

      createCustomer: (values) =>
        run("customer.create", (current) => {
          const now = new Date().toISOString();
          const customer: Customer = { id: newId("c"), ...values, createdAt: now, updatedAt: now };
          commit({ ...current, customers: [customer, ...current.customers] });
          void repo().saveCustomer(customer);
          toast({ message: `${customer.name} を登録しました` });
          return customer;
        }),

      deleteCustomer: (id) => {
        run("customer.delete", (current) => {
          const customer = current.customers.find((c) => c.id === id);
          if (!customer) return;
          if (current.deals.some((d) => d.customerId === id)) {
            throw new DomainError("案件が紐づいている顧客は削除できません");
          }
          commit({ ...current, customers: current.customers.filter((c) => c.id !== id) });
          void repo().deleteCustomer(id);
          toast({ message: `${customer.name} を削除しました` });
        });
      },

      updateCompany: (company) => {
        run("settings.manage", (current) => {
          const settings = { ...current.settings, company };
          commit({ ...current, settings });
          void repo().saveSettings(settings);
          toast({ message: "自社情報を保存しました" });
        });
      },

      resetData: async () => {
        const fresh = await repo().reset();
        window.localStorage.removeItem(GUIDE_KEY);
        setGuideVisible(true);
        commit(fresh);
        toast({ message: "デモデータを初期状態に戻しました", tone: "info" });
      },

      guideVisible,
      dismissGuide: () => {
        window.localStorage.setItem(GUIDE_KEY, "1");
        setGuideVisible(false);
      },
    };
  }, [data, today, role, guideVisible, run, commit, meta, toast]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
