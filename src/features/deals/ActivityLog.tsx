"use client";

import { ArrowRightLeft, CircleDollarSign, FilePlus2, MessageSquareText, ReceiptText } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { formatDateTime } from "@/domain/dates";
import type { Activity, ActivityKind } from "@/domain/types";

const ICON: Record<ActivityKind, typeof FilePlus2> = {
  created: FilePlus2,
  status: ArrowRightLeft,
  invoice: ReceiptText,
  payment: CircleDollarSign,
  note: MessageSquareText,
};
const ICON_STYLE: Record<ActivityKind, string> = {
  created: "bg-neutral-soft text-ink-muted",
  status: "bg-info-soft text-info",
  invoice: "bg-warning-soft text-warning",
  payment: "bg-success-soft text-success",
  note: "bg-neutral-soft text-ink-muted",
};

export function ActivityLog({ activities, onAddNote, lockedReason }: { activities: Activity[]; onAddNote: (text: string) => void; lockedReason: string | null }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return setError("メモを入力してください");
    if (v.length > 300) return setError("300文字以内で入力してください");
    onAddNote(v);
    setText("");
    setError("");
  };

  return (
    <Card>
      <CardHeader title="活動ログ" description="ステータス変更・請求発行は自動で記録されます" />
      {!lockedReason && (
        <form onSubmit={submit} className="px-5 pb-4">
          <textarea
            aria-label="メモ"
            value={text}
            onChange={(e) => (setText(e.target.value), setError(""))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
            }}
            rows={2}
            placeholder="打ち合わせ内容や連絡事項をメモ（⌘/Ctrl + Enter で追加）"
            className="w-full resize-none rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-line ring-inset placeholder:text-ink-subtle/70 focus:ring-2 focus:ring-accent focus:outline-none"
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <div className="mt-2 flex justify-end">
            <Button size="sm" type="submit">
              メモを追加
            </Button>
          </div>
        </form>
      )}
      <ol className="relative px-5 pb-5">
        {activities.map((a, i) => {
          const Icon = ICON[a.kind];
          return (
            <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
              {i < activities.length - 1 && <span className="absolute top-7 bottom-0 left-[13px] w-px bg-line" aria-hidden />}
              <span className={cn("relative grid size-7 shrink-0 place-items-center rounded-full", ICON_STYLE[a.kind])}>
                <Icon className="size-3.5" aria-hidden />
              </span>
              <div className="min-w-0 pt-0.5">
                <p className={cn("text-[13px] leading-snug", a.kind === "note" ? "whitespace-pre-wrap rounded-lg bg-canvas px-3 py-2 text-ink" : "text-ink")}>{a.message}</p>
                <p className="mt-1 text-[11px] text-ink-subtle tabular-nums">
                  {a.actor} ・ {formatDateTime(a.at)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
