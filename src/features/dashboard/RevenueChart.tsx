"use client";

import { useState } from "react";
import type { MonthlyPoint } from "@/domain/analytics";
import { formatNumber, formatYen } from "@/domain/money";
import { cn } from "@/components/ui/cn";

/** 4 等分しても目盛りがきりの良い値になる上限を求める（例: 6,196,000 → 8,000,000） */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const n = value / exp;
  const step = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((c) => n <= c) ?? 10;
  return step * exp;
}

const man = (v: number) => `${formatNumber(Math.round(v / 10_000))}万`;

export function RevenueChart({ points }: { points: MonthlyPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...points.map((p) => p.amount)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => r * max);

  return (
    <div>
      <div className="relative flex h-56 gap-2 sm:gap-3">
        {/* Y 軸目盛り */}
        <div className="flex w-12 shrink-0 flex-col-reverse justify-between pb-6 text-right text-[11px] text-ink-subtle tabular-nums" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="-mb-1.5 leading-none">
              {man(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {/* グリッド */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col-reverse justify-between" aria-hidden>
            {ticks.map((t, i) => (
              <div key={t} className={cn("h-px", i === 0 ? "bg-line" : "bg-line-soft")} />
            ))}
          </div>
          <div className="absolute inset-0 flex items-end gap-2 sm:gap-4">
            {points.map((p, i) => {
              const h = (p.amount / max) * 100;
              const active = hover === i;
              return (
                <div
                  key={p.month}
                  className="group relative flex h-full flex-1 flex-col justify-end outline-none"
                  tabIndex={0}
                  aria-label={`${p.label}${p.isCurrent ? "（見込）" : ""} ${formatYen(p.amount)}、${p.dealCount}件`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                >
                  <div className="relative mb-6 flex flex-1 items-end justify-center">
                    {active && (
                      <div
                        role="tooltip"
                        className="absolute z-10 w-max -translate-y-2 rounded-lg bg-primary px-2.5 py-1.5 text-center text-xs text-white shadow-pop"
                        style={{ bottom: `${h}%` }}
                      >
                        <p className="text-[10px] text-zinc-400">
                          {p.month.replace("-", "年")}月{p.isCurrent && "（見込）"}
                        </p>
                        <p className="font-semibold tabular-nums">{formatYen(p.amount)}</p>
                        <p className="text-[10px] text-zinc-400 tabular-nums">{p.dealCount} 件</p>
                      </div>
                    )}
                    <div
                      className={cn(
                        "w-full max-w-[44px] rounded-t-[4px] transition-[height,background-color] duration-300",
                        p.isCurrent
                          ? "bg-[repeating-linear-gradient(135deg,#2563eb_0_6px,#3b82f6_6px_12px)]"
                          : active
                            ? "bg-zinc-900"
                            : "bg-zinc-700",
                      )}
                      style={{ height: `${Math.max(h, p.amount > 0 ? 1.5 : 0)}%` }}
                    />
                  </div>
                  <span className={cn("absolute inset-x-0 bottom-0 text-center text-xs tabular-nums", p.isCurrent ? "font-semibold text-ink" : "text-ink-subtle")}>
                    {p.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-subtle">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-zinc-700" aria-hidden />
          確定（受注以降・納期月ベース・税抜）
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-[repeating-linear-gradient(135deg,#2563eb_0_3px,#3b82f6_3px_6px)]" aria-hidden />
          今月（見込・進行中を含む）
        </span>
      </div>
      <table className="sr-only">
        <caption>月別売上推移</caption>
        <thead>
          <tr>
            <th>月</th>
            <th>売上（税抜）</th>
            <th>件数</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.month}>
              <td>{p.month}</td>
              <td>{formatYen(p.amount)}</td>
              <td>{p.dealCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
