"use client";

import { Lock } from "lucide-react";
import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dangerGhost";
type Size = "sm" | "md" | "icon" | "iconSm";

const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover shadow-sm",
  secondary: "bg-white text-ink ring-1 ring-inset ring-line hover:bg-hover shadow-[0_1px_1px_rgb(0_0_0/0.03)]",
  ghost: "text-ink-muted hover:bg-hover hover:text-ink",
  danger: "bg-danger text-white hover:bg-red-800",
  dangerGhost: "text-danger hover:bg-danger-soft",
};
const SIZE: Record<Size, string> = {
  md: "h-9 px-3.5 text-sm gap-1.5",
  sm: "h-8 px-2.5 text-[13px] gap-1.5",
  icon: "size-9",
  iconSm: "size-8",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  /** 権限不足などで操作できない理由。指定時はフォーカス可能なまま無効化し、理由をツールチップ表示する */
  disabledReason?: string | null;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", icon, disabledReason, className, children, onClick, type = "button", ...rest },
  ref,
) {
  const tipId = useId();
  const locked = Boolean(disabledReason);
  const button = (
    <button
      ref={ref}
      type={type}
      aria-disabled={locked || undefined}
      aria-describedby={locked ? tipId : undefined}
      onClick={(e) => {
        if (locked) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors",
        "disabled:pointer-events-none disabled:opacity-45",
        locked && "cursor-not-allowed! opacity-45",
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {locked ? <Lock className="size-3.5" aria-hidden /> : icon}
      {children}
    </button>
  );
  if (!locked) return button;
  return (
    <span className="group/tip relative inline-flex">
      {button}
      <span
        id={tipId}
        role="tooltip"
        className="pointer-events-none absolute bottom-full right-0 z-50 mb-2 hidden w-max max-w-[240px] rounded-lg bg-primary px-2.5 py-1.5 text-xs leading-snug font-normal text-white shadow-pop group-focus-within/tip:block group-hover/tip:block"
      >
        {disabledReason}
      </span>
    </span>
  );
});
