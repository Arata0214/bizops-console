"use client";

import { Check, ListChecks, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/components/ui/cn";
import { Input } from "@/components/ui/Field";
import { newId } from "@/domain/ids";
import type { DealTask } from "@/domain/types";

export function TaskList({ tasks, onChange, lockedReason }: { tasks: DealTask[]; onChange: (tasks: DealTask[]) => void; lockedReason: string | null }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const done = tasks.filter((t) => t.done).length;

  const add = (e: FormEvent) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) return setError("タスク名を入力してください");
    if (value.length > 60) return setError("60文字以内で入力してください");
    onChange([...tasks, { id: newId("t"), title: value, done: false, createdAt: new Date().toISOString() }]);
    setTitle("");
    setError("");
  };

  return (
    <Card>
      <CardHeader
        title="タスク"
        description={tasks.length ? `${done} / ${tasks.length} 完了` : "納品までのやることを管理"}
        action={
          tasks.length > 0 && (
            <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-line-soft" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={tasks.length} aria-label="タスク進捗">
              <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${(done / tasks.length) * 100}%` }} />
            </div>
          )
        }
      />
      <ul className="px-3">
        {tasks.map((t) => (
          <li key={t.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-hover">
            <button
              type="button"
              role="checkbox"
              aria-checked={t.done}
              aria-label={`${t.title}を${t.done ? "未完了" : "完了"}にする`}
              aria-disabled={Boolean(lockedReason)}
              title={lockedReason ?? undefined}
              onClick={() => !lockedReason && onChange(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
              className={cn(
                "grid size-[18px] shrink-0 place-items-center rounded-[5px] ring-1 ring-inset transition-colors",
                t.done ? "bg-primary text-white ring-primary" : "bg-white ring-zinc-300 hover:ring-zinc-400",
                lockedReason && "cursor-not-allowed! opacity-60",
              )}
            >
              {t.done && <Check className="size-3" strokeWidth={3} aria-hidden />}
            </button>
            <span className={cn("min-w-0 flex-1 text-sm", t.done && "text-ink-subtle line-through")}>{t.title}</span>
            {!lockedReason && (
              <button
                type="button"
                aria-label={`${t.title}を削除`}
                onClick={() => onChange(tasks.filter((x) => x.id !== t.id))}
                className="rounded p-1 text-ink-subtle opacity-0 group-hover:opacity-100 hover:text-danger focus-visible:opacity-100"
              >
                <X className="size-3.5" />
              </button>
            )}
          </li>
        ))}
        {tasks.length === 0 && (
          <li className="flex items-center gap-2 px-2 py-3 text-sm text-ink-subtle">
            <ListChecks className="size-4" aria-hidden />
            タスクはまだありません
          </li>
        )}
      </ul>
      {lockedReason ? (
        <p className="px-5 pt-2 pb-5 text-xs text-ink-subtle">{lockedReason}</p>
      ) : (
        <form onSubmit={add} className="px-5 pt-2 pb-5">
          <div className="flex gap-2">
            <Input aria-label="新しいタスク" value={title} onChange={(e) => (setTitle(e.target.value), setError(""))} placeholder="タスクを追加（Enter で登録）" aria-invalid={Boolean(error)} />
            <Button type="submit" size="icon" aria-label="タスクを追加">
              <Plus className="size-4" />
            </Button>
          </div>
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </form>
      )}
    </Card>
  );
}
