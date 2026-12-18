"use client";

import { ArrowRight, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { useShell } from "./AppShell";

export function GuideCard() {
  const { guideVisible, dismissGuide, data } = useStore();
  const { openSpec } = useShell();
  if (!guideVisible || !data) return null;

  const delivered = data.deals.find((d) => d.status === "delivered");
  const steps = [
    {
      title: "案件を進めて請求書を発行",
      body: "納品済みの案件で見積明細を確認し「見積から請求書を作成」。状態機械に沿ってステータスが遷移し、活動ログに自動記録されます。",
      href: delivered ? `/deals/${delivered.id}` : "/deals",
      cta: "納品済みの案件を開く",
    },
    {
      title: "ワンクリックで入金消込",
      body: "請求管理で期限超過の請求を「入金消込」。入金日が記録され、紐づく案件も自動で「入金済」に連携します。",
      href: "/invoices",
      cta: "請求管理へ",
    },
    {
      title: "ロールを切り替えて権限を確認",
      body: "設定で「閲覧のみ」に切り替えると、作成・編集・削除ボタンが理由付きで即座に無効化されます。",
      href: "/settings",
      cta: "設定へ",
    },
  ];

  return (
    <section aria-labelledby="guide-title" className="relative mb-6 overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="flex items-start justify-between gap-3 px-5 pt-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-ink" aria-hidden />
          <h2 id="guide-title" className="text-sm font-semibold">
            このデモの見どころ 3 ステップ
          </h2>
        </div>
        <button type="button" onClick={dismissGuide} aria-label="ガイドを閉じる" className="-mr-2 rounded-lg p-1.5 text-ink-subtle hover:bg-hover hover:text-ink">
          <X className="size-4" />
        </button>
      </div>
      <ol className="grid gap-3 p-4 pt-3 sm:px-6 sm:pb-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-xl bg-canvas/70 p-4">
            <span className="mb-2 grid size-6 place-items-center rounded-full bg-primary text-xs font-semibold text-white tabular-nums">{i + 1}</span>
            <p className="text-sm font-semibold">{s.title}</p>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-ink-muted">{s.body}</p>
            <Link href={s.href} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              {s.cta}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
      <p className="border-t border-line-soft px-5 py-2.5 text-xs text-ink-subtle sm:px-6">
        設計の背景は{" "}
        <button type="button" onClick={() => openSpec()} className="font-medium text-accent hover:underline">
          設計・仕様メモ
        </button>{" "}
        にまとめています。閉じたガイドは「データをリセット」で再表示されます。
      </p>
    </section>
  );
}
