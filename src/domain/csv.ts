/** 表計算ソフトで開いたときに文字化けしないよう UTF-8 BOM を付与する */
export const UTF8_BOM = "﻿";

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | null | undefined;
}

/** 表計算ソフトで数式として解釈される先頭文字（CSV インジェクション対策） */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  let text = value;
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** RFC 4180 準拠（CRLF 改行・ダブルクォートのエスケープ）の CSV 文字列を生成する */
export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[], options: { bom?: boolean } = {}): string {
  const { bom = true } = options;
  const lines = [
    columns.map((c) => escapeCsvCell(c.header)).join(","),
    ...rows.map((row) => columns.map((c) => escapeCsvCell(c.value(row))).join(",")),
  ];
  return (bom ? UTF8_BOM : "") + lines.join("\r\n") + "\r\n";
}
