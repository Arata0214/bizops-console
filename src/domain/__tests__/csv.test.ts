import { describe, expect, it } from "vitest";
import { escapeCsvCell, toCsv, UTF8_BOM } from "../csv";

describe("CSV エクスポート", () => {
  const rows = [
    { name: "株式会社カスミ野フーズ", note: "特設ページ, バナー", amount: 380000 },
    { name: '"引用"を含む', note: "改行\nあり", amount: 0 },
  ];
  const cols = [
    { header: "顧客名", value: (r: (typeof rows)[number]) => r.name },
    { header: "備考", value: (r: (typeof rows)[number]) => r.note },
    { header: "金額", value: (r: (typeof rows)[number]) => r.amount },
  ];

  it("先頭に UTF-8 BOM を付与し CRLF で改行する", () => {
    const csv = toCsv(rows, cols);
    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    expect(csv.slice(1).split("\r\n")[0]).toBe("顧客名,備考,金額");
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("カンマ・改行・ダブルクォートをエスケープする", () => {
    const lines = toCsv(rows, cols, { bom: false }).split("\r\n");
    expect(lines[1]).toBe('株式会社カスミ野フーズ,"特設ページ, バナー",380000');
    expect(lines[2]).toBe('"""引用""を含む","改行\nあり",0');
  });

  it("数式インジェクションを防ぐため = + - @ で始まる文字列を無害化する", () => {
    expect(escapeCsvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(escapeCsvCell("+81")).toBe("'+81");
    expect(escapeCsvCell("@SUM")).toBe("'@SUM");
    expect(escapeCsvCell(-500)).toBe("-500"); // 数値はそのまま
  });

  it("null / undefined / 非有限数は空セルにする", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
    expect(escapeCsvCell(Number.NaN)).toBe("");
  });
});
