import type { ISODate } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** ローカルタイムゾーン基準で YYYY-MM-DD を返す（toISOString の UTC ずれを避ける） */
export function toISODate(date: Date): ISODate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: ISODate): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(value: ISODate, days: number): ISODate {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** 月末日を超えないように月を加算する（1/31 + 1ヶ月 → 2/28） */
export function addMonths(value: ISODate, months: number): ISODate {
  const date = parseISODate(value);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toISODate(date);
}

export function endOfMonth(value: ISODate): ISODate {
  const date = parseISODate(value);
  return toISODate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

export function monthKey(value: ISODate): string {
  return value.slice(0, 7);
}

export function diffDays(from: ISODate, to: ISODate): number {
  const ms = parseISODate(to).getTime() - parseISODate(from).getTime();
  return Math.round(ms / 86_400_000);
}

export function formatDate(value: ISODate | undefined): string {
  if (!value) return "—";
  const d = parseISODate(value);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}

export function formatDateTime(value: string): string {
  const d = new Date(value);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function relativeDays(today: ISODate, target: ISODate): string {
  const d = diffDays(today, target);
  if (d === 0) return "今日";
  if (d === 1) return "明日";
  if (d === -1) return "昨日";
  return d > 0 ? `${d}日後` : `${-d}日超過`;
}
