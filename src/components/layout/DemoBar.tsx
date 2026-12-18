"use client";

import { FileText, RotateCcw } from "lucide-react";

export function DemoBar({ onOpenSpec, onReset }: { onOpenSpec: () => void; onReset: () => void }) {
  return (
    <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line bg-white px-3 text-xs text-ink-muted sm:px-4">
      <span className="hidden rounded bg-neutral-soft px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-ink-muted sm:inline">DEMO</span>
      <p className="min-w-0 flex-1 truncate">
        <span className="font-medium text-ink">自主制作デモ</span>
        <span className="mx-1.5 text-line">｜</span>
        <span className="hidden sm:inline">データはこのブラウザ内にのみ保存されます</span>
        <span className="sm:hidden">データはブラウザ内のみに保存</span>
      </p>
      <button type="button" onClick={onOpenSpec} className="inline-flex h-7 items-center gap-1 rounded-md px-2 font-medium text-ink hover:bg-hover">
        <FileText className="size-3.5" aria-hidden />
        仕様メモ
      </button>
      <button type="button" onClick={onReset} className="inline-flex h-7 items-center gap-1 rounded-md px-2 font-medium text-ink-muted hover:bg-hover hover:text-ink">
        <RotateCcw className="size-3.5" aria-hidden />
        <span className="hidden sm:inline">データをリセット</span>
        <span className="sm:hidden">リセット</span>
      </button>
    </div>
  );
}
