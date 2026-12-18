import { formatYen } from "@/domain/money";
import { cn } from "./cn";

export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={cn("tabular-nums whitespace-nowrap", className)}>{formatYen(value)}</span>;
}
