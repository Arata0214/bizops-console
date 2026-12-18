"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "./cn";

export interface Segment<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/** グレーのトラック＋白いアクティブピル。←→キーで移動できる tablist */
export function SegmentedTabs<T extends string>({
  segments,
  value,
  onChange,
  label,
  className,
}: {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : -1) + segments.length) % segments.length;
    const seg = segments[next];
    if (!seg) return;
    onChange(seg.value);
    refs.current[next]?.focus();
  };
  return (
    <div className={cn("max-w-full overflow-x-auto [scrollbar-width:none]", className)}>
      <div role="tablist" aria-label={label} className="inline-flex gap-0.5 rounded-[10px] bg-track p-[3px]">
        {segments.map((s, i) => {
          const active = s.value === value;
          return (
            <button
              key={s.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              type="button"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onKeyDown={(e) => onKeyDown(e, i)}
              onClick={() => onChange(s.value)}
              className={cn(
                "inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-all",
                active ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08),0_1px_1px_rgb(0_0_0/0.04)]" : "text-ink-subtle hover:text-ink",
              )}
            >
              {s.label}
              {s.count !== undefined && (
                <span className={cn("tabular-nums text-[11px]", active ? "text-ink-muted" : "text-ink-subtle/80")}>{s.count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
