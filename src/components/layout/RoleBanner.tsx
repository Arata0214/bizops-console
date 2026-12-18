"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { ROLE_LABEL } from "@/domain/permissions";
import { useStore } from "@/lib/store";

const MESSAGE = {
  member: "顧客の削除・入金消込・自社情報の変更は管理者のみ実行できます。",
  viewer: "閲覧とCSV出力のみ可能です。作成・編集・削除・入金消込は無効化されています。",
} as const;

export function RoleBanner() {
  const { role, data } = useStore();
  if (!data || role === "admin") return null;
  return (
    <div className="border-b border-warning/15 bg-warning-soft px-4 py-2 text-xs text-warning sm:px-6 lg:px-8" role="status">
      <div className="mx-auto flex max-w-[1280px] items-center gap-2">
        <ShieldAlert className="size-4 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1">
          <span className="font-semibold">「{ROLE_LABEL[role]}」ロールで表示中：</span>
          {MESSAGE[role]}
        </p>
        <Link href="/settings" className="shrink-0 font-medium underline underline-offset-2">
          切り替える
        </Link>
      </div>
    </div>
  );
}
