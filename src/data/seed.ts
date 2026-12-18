import { addDays, addMonths, endOfMonth, parseISODate, toISODate } from "@/domain/dates";
import { DEAL_STATUS_LABEL } from "@/domain/dealStatus";
import { createInvoiceFromDeal } from "@/domain/invoice";
import { formatYen } from "@/domain/money";
import type { Activity, AppData, Customer, Deal, DealStatus, DealTask, Invoice, ISODate, LineItem } from "@/domain/types";
import { DEAL_STATUSES } from "@/domain/types";
import { DEFAULT_COMPANY } from "./company";

/**
 * デモ用シードデータ。すべて架空の企業・人物です。
 * 日付は「今日」からの相対値で生成するため、いつ開いても
 * 今月の案件・期限が近い請求として自然に見える。
 */

type Item = [name: string, quantity: number, unit: string, unitPrice: number];

interface DealSeed {
  title: string;
  customer: string;
  owner: string;
  status: DealStatus;
  due: ISODate;
  items: Item[];
  tasks?: [string, boolean][];
  note?: string;
  /** 請求書の発行日（invoiced / paid のみ） */
  invoicedOn?: ISODate;
  paidOn?: ISODate;
}

const CUSTOMERS: Omit<Customer, "createdAt" | "updatedAt">[] = [
  { id: "c01", name: "株式会社みなと丘ロジスティクス", industry: "物流・倉庫", contactName: "石動 健吾", contactEmail: "k.isurugi@minatooka-logi.example", phone: "045-000-1182", address: "神奈川県横浜市架空区みなと丘3-8-1" },
  { id: "c02", name: "株式会社カスミ野フーズ", industry: "食品製造", contactName: "早瀬 千尋", contactEmail: "c.hayase@kasuminofoods.example", phone: "048-000-2271", address: "埼玉県架空市霞野1-22-5" },
  { id: "c03", name: "北陵メディカルサプライ株式会社", industry: "医療機器卸", contactName: "宮園 隆之", contactEmail: "t.miyazono@hokuryo-ms.example", phone: "011-000-3390", address: "北海道札幌市架空区北陵7条2-4" },
  { id: "c04", name: "株式会社しろがね工務店", industry: "建設・リフォーム", contactName: "柏木 遥", contactEmail: "h.kashiwagi@shirogane-koumu.example", phone: "052-000-4418", address: "愛知県名古屋市架空区白銀町5-11" },
  { id: "c05", name: "合同会社ルミナ堂", industry: "EC・雑貨", contactName: "東雲 彩花", contactEmail: "ayaka@luminado.example", phone: "06-0000-5523", address: "大阪府大阪市架空区灯町2-3-9" },
  { id: "c06", name: "株式会社朝凪スクールワークス", industry: "教育・研修", contactName: "小野寺 涼介", contactEmail: "r.onodera@asanagi-sw.example", phone: "092-000-6604", address: "福岡県福岡市架空区朝凪4-1-17" },
  { id: "c07", name: "株式会社凪浜リゾート", industry: "宿泊・観光", contactName: "真壁 由紀", contactEmail: "y.makabe@nagihama-resort.example", phone: "0898-00-7735", address: "愛媛県架空市凪浜1100" },
  { id: "c08", name: "槙原テクノ精工株式会社", industry: "精密部品製造", contactName: "久住 拓真", contactEmail: "t.kusumi@makihara-tech.example", phone: "0263-00-8846", address: "長野県架空市槙原工業団地12" },
];

const minDate = (a: ISODate, b: ISODate) => (a < b ? a : b);

export function createSeedData(todayDate: Date = new Date()): AppData {
  const today = toISODate(todayDate);
  const firstOfMonth = `${today.slice(0, 7)}-01`;
  /** 今月から offset ヶ月後の day 日（月末を超える場合は月末） */
  const m = (offset: number, day: number): ISODate => {
    const base = addMonths(firstOfMonth, offset);
    const last = Number(endOfMonth(base).slice(8));
    return `${base.slice(0, 8)}${String(Math.min(day, last)).padStart(2, "0")}`;
  };
  const d = (offset: number) => addDays(today, offset);
  const past = (date: ISODate) => minDate(date, today);
  const thisMonthEnd = endOfMonth(today);

  const deals: DealSeed[] = [
    // ── 入金済（過去月の売上実績）
    { title: "物流管理画面 UI 改善", customer: "c01", owner: "中嶋 怜", status: "paid", due: m(-5, 18), items: [["UI 設計・ワイヤーフレーム", 6, "人日", 64000], ["画面実装（React）", 14, "人日", 68000], ["ディレクション", 1, "式", 180000]], invoicedOn: m(-5, 22), paidOn: m(-4, 28) },
    { title: "商品撮影＋EC 商品ページ制作（春夏）", customer: "c05", owner: "樋口 菜摘", status: "paid", due: m(-5, 26), items: [["商品撮影（40点）", 40, "点", 4500], ["商品ページ制作", 40, "頁", 9000]], invoicedOn: m(-5, 28), paidOn: m(-4, 30) },
    { title: "研修申込フォーム改修", customer: "c06", owner: "藤代 航", status: "paid", due: m(-4, 12), items: [["フォーム改修", 5, "人日", 62000], ["テスト・リリース作業", 1, "式", 90000]], invoicedOn: m(-4, 15), paidOn: m(-3, 29) },
    { title: "工務店コーポレートサイト リニューアル", customer: "c04", owner: "中嶋 怜", status: "paid", due: m(-4, 25), items: [["ディレクション", 1, "式", 350000], ["デザイン（TOP＋下層8P）", 1, "式", 620000], ["CMS 構築", 1, "式", 780000]], invoicedOn: m(-4, 27), paidOn: m(-3, 30) },
    { title: "部品カタログ PDF 自動生成ツール", customer: "c08", owner: "相馬 一輝", status: "paid", due: m(-3, 20), items: [["要件定義", 3, "人日", 72000], ["開発", 18, "人日", 70000], ["保守引継ぎ資料", 1, "式", 60000]], invoicedOn: m(-3, 24), paidOn: m(-2, 30) },
    { title: "宿泊プラン LP 制作（秋季）", customer: "c07", owner: "樋口 菜摘", status: "paid", due: m(-3, 8), items: [["LP デザイン", 1, "式", 280000], ["コーディング", 1, "式", 220000], ["予約導線 A/B テスト設定", 1, "式", 80000]], invoicedOn: m(-3, 10), paidOn: m(-2, 27) },
    { title: "医療機器 在庫照会 API 連携", customer: "c03", owner: "藤代 航", status: "paid", due: m(-2, 14), items: [["API 設計", 4, "人日", 75000], ["連携バッチ開発", 12, "人日", 72000], ["運用手順書", 1, "式", 120000]], invoicedOn: m(-2, 16), paidOn: m(-1, 26) },
    { title: "倉庫スタッフ向けシフト表アプリ", customer: "c01", owner: "相馬 一輝", status: "paid", due: m(-2, 27), items: [["プロトタイプ開発", 10, "人日", 66000], ["ユーザーテスト実施", 1, "式", 150000]], invoicedOn: m(-2, 28), paidOn: m(-1, 29) },
    { title: "院内向け発注ポータル 改修", customer: "c03", owner: "相馬 一輝", status: "paid", due: m(-1, 18), items: [["改修設計", 4, "人日", 72000], ["発注ポータル改修", 22, "人日", 70000], ["受入テスト支援", 1, "式", 180000]], invoicedOn: m(-1, 20), paidOn: past(m(0, 10)) },
    { title: "食品表示ラベル データ整備", customer: "c02", owner: "樋口 菜摘", status: "paid", due: m(-1, 10), items: [["データクレンジング", 1200, "件", 350], ["チェックリスト作成", 1, "式", 85000]], invoicedOn: m(-1, 12), paidOn: past(m(0, 5)) },

    // ── 請求済（未入金）
    { title: "採用サイト 職種ページ追加", customer: "c06", owner: "中嶋 怜", status: "invoiced", due: m(-2, 20), items: [["職種ページ制作", 6, "頁", 48000], ["写真レタッチ", 30, "点", 2500]], invoicedOn: m(-2, 22), note: "先方経理の支払処理が遅れている旨、早瀬様経由で連絡あり" },
    { title: "季節限定ギフト 特設ページ", customer: "c02", owner: "樋口 菜摘", status: "invoiced", due: m(-1, 24), items: [["特設ページ制作", 1, "式", 380000], ["バナー制作", 6, "点", 18000]], invoicedOn: m(-1, 27) },
    { title: "部品検索システム 保守（下期）", customer: "c08", owner: "相馬 一輝", status: "invoiced", due: past(d(-6)), items: [["保守運用（月額）", 6, "ヶ月", 85000]], invoicedOn: past(d(-4)) },

    // ── 納品（請求書発行待ち）
    { title: "予約管理ダッシュボード開発", customer: "c07", owner: "藤代 航", status: "delivered", due: past(d(-3)), items: [["要件定義・画面設計", 5, "人日", 72000], ["ダッシュボード開発", 16, "人日", 70000], ["データ移行", 1, "式", 140000], ["ディレクション", 1, "式", 200000]], tasks: [["受入テスト完了の確認", true], ["納品物（ソース一式）の引渡し", true], ["請求書の発行", false]] },
    { title: "工事写真共有アプリ 追加機能", customer: "c04", owner: "中嶋 怜", status: "delivered", due: past(d(-1)), items: [["写真一括アップロード機能", 4, "人日", 68000], ["権限設定画面", 3, "人日", 68000]], tasks: [["納品報告メール送付", true], ["請求書の発行", false]] },

    // ── 進行中
    { title: "オンライン研修 受講管理システム", customer: "c06", owner: "藤代 航", status: "in_progress", due: thisMonthEnd, items: [["要件定義", 5, "人日", 72000], ["受講管理機能 開発", 20, "人日", 70000], ["修了証 PDF 出力", 1, "式", 180000], ["ディレクション", 1, "式", 250000]], tasks: [["要件定義書の合意", true], ["管理画面 β 版レビュー", true], ["受講者画面 実装", false], ["本番環境構築", false]] },
    { title: "ルミナ堂 EC リプレイス", customer: "c05", owner: "樋口 菜摘", status: "in_progress", due: m(1, 20), items: [["現行サイト調査", 1, "式", 150000], ["デザイン", 1, "式", 540000], ["EC 構築", 1, "式", 1200000], ["商品データ移行", 860, "件", 300]], tasks: [["サイトマップ確定", true], ["デザインカンプ提出", false], ["決済テスト", false]] },
    { title: "配送ルート最適化 PoC", customer: "c01", owner: "相馬 一輝", status: "in_progress", due: thisMonthEnd, items: [["PoC 設計", 3, "人日", 80000], ["アルゴリズム検証", 10, "人日", 80000], ["検証レポート作成", 1, "式", 160000]], tasks: [["配送実績データ受領", true], ["検証環境構築", true], ["中間報告会", false]] },
    { title: "医療機器 取扱説明動画 LP", customer: "c03", owner: "中嶋 怜", status: "in_progress", due: m(1, 10), items: [["LP 制作", 1, "式", 420000], ["動画埋め込み・最適化", 1, "式", 90000]], tasks: [["薬機法表現チェック依頼", false]] },

    // ── 受注
    { title: "社内ポータル リニューアル", customer: "c08", owner: "藤代 航", status: "won", due: m(2, 25), items: [["要件定義", 8, "人日", 72000], ["ポータル構築", 25, "人日", 70000], ["SSO 連携調査", 1, "式", 200000]], tasks: [["キックオフ日程調整", false]] },
    { title: "温泉旅館 多言語サイト追加", customer: "c07", owner: "樋口 菜摘", status: "won", due: m(1, 28), items: [["翻訳管理（英・繁中）", 2, "言語", 160000], ["多言語対応実装", 1, "式", 300000]] },

    // ── 商談中
    { title: "見積自動作成ツール 開発", customer: "c04", owner: "中嶋 怜", status: "negotiation", due: m(3, 15), items: [["要件定義", 6, "人日", 72000], ["開発", 30, "人日", 70000]], note: "柏木様より予算感の再確認依頼あり。来週再提案予定" },
    { title: "工場見学 予約サイト", customer: "c02", owner: "相馬 一輝", status: "negotiation", due: m(2, 12), items: [["予約サイト構築", 1, "式", 680000]] },
    { title: "倉庫 IoT センサー可視化", customer: "c01", owner: "藤代 航", status: "negotiation", due: m(4, 20), items: [["PoC", 1, "式", 900000], ["ダッシュボード開発", 1, "式", 1400000]] },
    { title: "オウンドメディア 記事制作（月4本）", customer: "c05", owner: "樋口 菜摘", status: "negotiation", due: m(2, 28), items: [["記事制作", 12, "本", 45000]] },
  ];

  const customers: Customer[] = CUSTOMERS.map((c, i) => {
    const created = `${m(-7 + Math.floor(i / 3), 3 + i * 2)}T10:00:00.000Z`;
    return { ...c, createdAt: created, updatedAt: created };
  });

  const resultDeals: Deal[] = [];
  const invoices: Invoice[] = [];
  let seq = 0;
  const id = (p: string) => `${p}${String(++seq).padStart(3, "0")}`;
  const stamp = (date: ISODate, hour: number) => {
    const at = parseISODate(date);
    at.setHours(hour, 15 + (seq % 40), 0, 0);
    return at.toISOString();
  };

  deals.forEach((seed, index) => {
    const dealId = `d${String(index + 1).padStart(2, "0")}`;
    const lineItems: LineItem[] = seed.items.map(([name, quantity, unit, unitPrice], i) => ({
      id: `${dealId}_li${i + 1}`,
      name,
      quantity,
      unit,
      unitPrice,
    }));
    const createdOn = minDate(addDays(seed.due, -45), addDays(today, -2));
    const createdAt = stamp(createdOn, 10);
    const activities: Activity[] = [{ id: id("a"), kind: "created", message: "案件を作成", actor: seed.owner, at: createdAt }];

    // 現在ステータスに至るまでの遷移履歴を生成
    const target = DEAL_STATUSES.indexOf(seed.status);
    const manualSteps = Math.min(target, 3); // won / in_progress / delivered は手動遷移
    for (let s = 1; s <= manualSteps; s++) {
      const from = DEAL_STATUSES[s - 1]!;
      const to = DEAL_STATUSES[s]!;
      const progress = s / 4;
      const on = minDate(addDays(createdOn, Math.round(45 * progress)), seed.due);
      activities.unshift({ id: id("a"), kind: "status", message: `ステータスを「${DEAL_STATUS_LABEL[from]}」から「${DEAL_STATUS_LABEL[to]}」に変更`, actor: seed.owner, at: stamp(minDate(on, today), 11 + s) });
    }
    if (seed.note) {
      activities.unshift({ id: id("a"), kind: "note", message: seed.note, actor: seed.owner, at: stamp(past(d(-2)), 17) });
    }
    const tasks: DealTask[] = (seed.tasks ?? []).map(([title, done], i) => ({
      id: `${dealId}_t${i + 1}`,
      title,
      done,
      createdAt: stamp(createdOn, 12),
    }));

    let deal: Deal = {
      id: dealId,
      code: `PJ-${createdOn.slice(2, 4)}${createdOn.slice(5, 7)}-${String(index + 1).padStart(3, "0")}`,
      title: seed.title,
      customerId: seed.customer,
      owner: seed.owner,
      status: seed.status === "invoiced" || seed.status === "paid" ? "delivered" : seed.status,
      dueDate: seed.due,
      lineItems,
      tasks,
      activities,
      createdAt,
      updatedAt: activities[0]!.at,
    };

    if (seed.invoicedOn) {
      const issueDate = past(seed.invoicedOn);
      let invoice = createInvoiceFromDeal({ deal, existingInvoices: invoices, issueDate, id: `inv${String(index + 1).padStart(2, "0")}` });
      const issuedAt = stamp(issueDate, 15);
      deal.activities.unshift(
        { id: id("a"), kind: "status", message: `ステータスを「納品」から「請求済」に変更`, actor: seed.owner, at: issuedAt },
        { id: id("a"), kind: "invoice", message: `請求書 ${invoice.number}（${formatYen(invoice.total)}）を発行`, actor: seed.owner, at: issuedAt },
      );
      deal = { ...deal, status: "invoiced", updatedAt: issuedAt };
      if (seed.paidOn) {
        const paidAt = past(seed.paidOn);
        invoice = { ...invoice, status: "paid", paidAt };
        const paidStamp = stamp(paidAt, 16);
        deal.activities.unshift(
          { id: id("a"), kind: "status", message: `ステータスを「請求済」から「入金済」に変更`, actor: "経理（管理者）", at: paidStamp },
          { id: id("a"), kind: "payment", message: `請求書 ${invoice.number} の入金を確認（${formatYen(invoice.total)}）`, actor: "経理（管理者）", at: paidStamp },
        );
        deal = { ...deal, status: "paid", updatedAt: paidStamp };
      }
      invoices.push(invoice);
    }
    deal.activities.sort((a, b) => b.at.localeCompare(a.at));
    resultDeals.push(deal);
  });

  return {
    customers,
    deals: resultDeals,
    invoices,
    settings: { role: "admin", company: { ...DEFAULT_COMPANY } },
  };
}
