import { Check } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { DEAL_STATUS_LABEL } from "@/domain/dealStatus";
import { DEAL_STATUSES, type DealStatus } from "@/domain/types";

export function StatusStepper({ status }: { status: DealStatus }) {
  const current = DEAL_STATUSES.indexOf(status);
  return (
    <ol className="flex items-center gap-1.5 overflow-x-auto pb-1" aria-label="案件の進捗">
      {DEAL_STATUSES.map((s, i) => {
        const done = i < current || status === "paid";
        const active = i === current && status !== "paid";
        return (
          <li key={s} className="flex min-w-0 flex-1 items-center gap-1.5" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums",
                done ? "bg-primary text-white" : active ? "bg-accent text-white ring-4 ring-accent/15" : "bg-line-soft text-ink-subtle",
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i + 1}
            </span>
            <span className={cn("whitespace-nowrap text-xs", active ? "font-semibold text-ink" : done ? "text-ink-muted" : "text-ink-subtle")}>{DEAL_STATUS_LABEL[s]}</span>
            {i < DEAL_STATUSES.length - 1 && <span className={cn("h-px min-w-3 flex-1", i < current ? "bg-primary" : "bg-line")} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
