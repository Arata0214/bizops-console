"use client";

import { Check, Minus } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Drawer } from "@/components/ui/Overlay";
import { cn } from "@/components/ui/cn";
import { DEAL_STATUS_LABEL, DEAL_TRANSITIONS, SYSTEM_DRIVEN } from "@/domain/dealStatus";
import { formatYen } from "@/domain/money";
import { ACTION_LABEL, PERMISSION_MATRIX, ROLE_LABEL, type Action } from "@/domain/permissions";
import { DEAL_STATUSES, type DealStatus, type Role } from "@/domain/types";
import { StateDiagram } from "./StateDiagram";

const SECTIONS = [
  { id: "purpose", label: "目的" },
  { id: "screens", label: "画面構成" },
  { id: "model", label: "データモデル" },
  { id: "states", label: "ステータス遷移" },
  { id: "roles", label: "権限" },
  { id: "money", label: "金額計算" },
  { id: "adr", label: "設計判断" },
  { id: "production", label: "本番化" },
];

export function SpecDrawer({ open, onClose, section }: { open: boolean; onClose: () => void; section?: string }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && section) {
      requestAnimationFrame(() => document.getElementById(`spec-${section}`)?.scrollIntoView({ block: "start" }));
    }
  }, [open, section]);

  const jump = (id: string) => document.getElementById(`spec-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <Drawer open={open} onClose={onClose} title="設計・仕様メモ" subtitle="BizOps Console の要件定義・設計判断・本番化の見積をまとめたドキュメント" widthClass="w-full sm:max-w-[720px]">
      <div ref={bodyRef}>
        <nav aria-label="仕様メモの目次" className="sticky top-0 z-10 border-b border-line bg-canvas/95 px-5 py-2.5 backdrop-blur sm:px-6">
          <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => jump(s.id)} className="h-7 whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-ink-muted hover:bg-white hover:text-ink">
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-5 p-5 sm:p-6">
          <Purpose />
          <Screens />
          <DataModel />
          <States />
          <Roles />
          <MoneyRules />
          <Adr />
          <Production />
        </div>
      </div>
    </Drawer>
  );
}

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={`spec-${id}`} className="scroll-mt-16 rounded-2xl bg-white p-5 shadow-card" aria-labelledby={`spec-${id}-h`}>
      <h3 id={`spec-${id}-h`} className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
        <span className="grid size-5 place-items-center rounded-md bg-primary text-[11px] text-white tabular-nums">{n}</span>
        {title}
      </h3>
      <div className="space-y-3 text-[13px] leading-relaxed text-ink-muted">{children}</div>
    </section>
  );
}

function SpecTable({ head, rows, numCols = [] }: { head: string[]; rows: ReactNode[][]; numCols?: number[] }) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="data-table text-[13px]">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} className={cn(numCols.includes(i) && "num")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={cn("py-2!", numCols.includes(j) && "num", j === 0 && "font-medium text-ink")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Purpose() {
  return (
    <Section id="purpose" n={1} title="目的・想定ユーザー">
      <p>
        従業員 <strong className="text-ink">10〜50 名規模の受託開発・制作会社</strong>
        を想定し、「案件の進捗」「見積と請求」「入金確認」が表計算ファイルと口頭共有に分散している状態を、1 つの画面で追える業務コンソールに置き換えることを目的とします。
      </p>
      <ul className="grid gap-2 sm:grid-cols-3">
        {[
          ["代表・責任者", "今月の売上見込と未入金を把握したい"],
          ["ディレクター", "担当案件の進捗・タスク・見積を管理したい"],
          ["経理担当", "請求書の発行状況と入金消込を確実に行いたい"],
        ].map(([who, need]) => (
          <li key={who} className="rounded-xl bg-canvas p-3">
            <p className="text-xs font-semibold text-ink">{who}</p>
            <p className="mt-0.5 text-xs">{need}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-subtle">※ 本デモに登場する企業・人物・金額はすべて架空のものです。</p>
    </Section>
  );
}

function Screens() {
  return (
    <Section id="screens" n={2} title="画面構成・機能一覧">
      <SpecTable
        head={["画面", "パス", "主な機能"]}
        rows={[
          ["ダッシュボード", "/", "KPI 4 指標、月別売上推移チャート、ステータス別サマリー、直近の進行中案件、期限超過・入金予定の請求"],
          ["案件一覧", "/deals", "ステータスタブ、リアルタイム検索、並び替え、新規作成（zod 検証）、CSV 出力（BOM 付き）、削除の取り消し"],
          ["案件詳細", "/deals/[id]", "状態機械に基づく遷移ボタン、見積明細エディタと税計算、請求書発行、タスク、活動ログ"],
          ["顧客管理", "/customers", "検索、新規登録（zod 検証）、案件数・累計取引額、詳細から案件へ遷移、削除（管理者のみ）"],
          ["請求管理", "/invoices", "ステータスフィルタ、ワンクリック入金消込（案件へ連携）、印刷対応の請求書プレビュー"],
          ["設定", "/settings", "ロール切替（全画面へ即時反映）、権限一覧、自社情報（請求書に反映）、データリセット"],
        ]}
      />
    </Section>
  );
}

const ENTITIES: { name: string; label: string; fields: string }[] = [
  { name: "Customer", label: "顧客", fields: "id, name, industry, contactName, contactEmail, phone, address" },
  { name: "Deal", label: "案件", fields: "id, code, title, customerId → Customer, owner, status: DealStatus, dueDate, lineItems[], tasks[], activities[]" },
  { name: "LineItem", label: "見積/請求明細", fields: "id, name, quantity, unit, unitPrice（整数円）" },
  { name: "Invoice", label: "請求書", fields: "id, number, dealId → Deal, customerId, issueDate, dueDate, lineItems[]（発行時スナップショット）, subtotal, tax, total, status: issued | paid, paidAt" },
  { name: "Activity / DealTask", label: "活動ログ / タスク", fields: "案件に従属（集約内）。kind: status | invoice | payment | note | created" },
  { name: "Settings", label: "設定", fields: "role, company（請求書の発行元・振込先）" },
];

function DataModel() {
  return (
    <Section id="model" n={3} title="データモデル">
      <p>
        <code className="rounded bg-canvas px-1 text-ink">Customer 1 ─ N Deal 1 ─ N Invoice</code>
        。タスク・活動ログ・見積明細は案件の集約に含め、案件単位で一貫して保存します。
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {ENTITIES.map((e) => (
          <div key={e.name} className="rounded-xl bg-canvas p-3">
            <p className="text-xs font-semibold text-ink">
              {e.name} <span className="font-normal text-ink-subtle">／{e.label}</span>
            </p>
            <p className="mt-1 font-mono text-[11px] leading-relaxed break-words">{e.fields}</p>
          </div>
        ))}
      </div>
      <p>
        画面は <code className="rounded bg-canvas px-1 text-ink">Repository</code> インターフェースにのみ依存します。現在は{" "}
        <code className="rounded bg-canvas px-1 text-ink">LocalStorageRepository</code>{" "}
        を注入していますが、同じ契約で REST API や DB を叩く実装に差し替えれば画面側は変更不要です。保存データは <code className="rounded bg-canvas px-1 text-ink">schemaVersion</code>{" "}
        を持ち、起動時に旧バージョンを段階的にマイグレーションします。
      </p>
      <pre className="overflow-x-auto rounded-xl bg-primary p-4 font-mono text-[11.5px] leading-relaxed text-zinc-300">
        {`interface Repository {
  loadAll(): Promise<AppData>;
  saveDeal(deal: Deal): Promise<void>;
  deleteDeal(id: string): Promise<void>;
  saveInvoice(invoice: Invoice): Promise<void>;
  saveCustomer(c: Customer): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
  reset(): Promise<AppData>;
}
// LocalStorageRepository  → 現在（schemaVersion: 3）
// HttpRepository          → 本番化時（fetch + 楽観的更新）`}
      </pre>
    </Section>
  );
}

function trigger(from: DealStatus, to: DealStatus): string {
  if (to === "invoiced") return "請求書発行";
  if (to === "paid") return "入金消込";
  const back = DEAL_STATUSES.indexOf(to) < DEAL_STATUSES.indexOf(from);
  return back ? "手動（差し戻し）" : "手動";
}

function States() {
  const rows = DEAL_STATUSES.flatMap((from) =>
    DEAL_TRANSITIONS[from].map((to) => [
      DEAL_STATUS_LABEL[from],
      DEAL_STATUS_LABEL[to],
      trigger(from, to),
      to === "invoiced" ? "見積明細が 1 件以上・未発行" : to === "paid" ? "紐づく請求書がすべて入金済" : SYSTEM_DRIVEN[to] ?? "—",
    ]),
  );
  return (
    <Section id="states" n={4} title="ステータス遷移（状態機械）">
      <StateDiagram />
      <p>
        遷移可否はドメイン層の <code className="rounded bg-canvas px-1 text-ink">canTransition()</code>{" "}
        が唯一の判定元です。UI は候補と理由を問い合わせて表示するだけなので、画面ごとに判定がズレることがありません。定義外の遷移はドメイン層で例外となり、保存されません。
      </p>
      <SpecTable head={["遷移元", "遷移先", "トリガー", "条件"]} rows={rows} />
    </Section>
  );
}

function Roles() {
  const roles: Role[] = ["admin", "member", "viewer"];
  return (
    <Section id="roles" n={5} title="ロール別権限マトリクス">
      <div className="-mx-1 overflow-x-auto">
        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th>操作</th>
              {roles.map((r) => (
                <th key={r} className="text-center!">
                  {ROLE_LABEL[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(PERMISSION_MATRIX) as Action[]).map((a) => (
              <tr key={a}>
                <td className="py-2! font-medium text-ink">{ACTION_LABEL[a]}</td>
                {roles.map((r) => (
                  <td key={r} className="py-2! text-center">
                    {PERMISSION_MATRIX[a][r] ? (
                      <Check className="mx-auto size-4 text-success" aria-label="可" />
                    ) : (
                      <Minus className="mx-auto size-4 text-zinc-300" aria-label="不可" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-subtle">
        デモではクライアント側で判定していますが、本番では同じマトリクスを API 側でも強制します（UI の無効化は利便性のため、認可はサーバーで担保）。
      </p>
    </Section>
  );
}

function MoneyRules() {
  return (
    <Section id="money" n={6} title="金額・消費税計算ルール">
      <ul className="list-disc space-y-1.5 pl-5">
        <li>金額はすべて<strong className="text-ink">整数（円）</strong>で保持し、浮動小数点の誤差を避ける。</li>
        <li>明細金額 = 数量 × 単価。数量に小数（0.5 人月など）を許容し、1 円未満は切り捨て。</li>
        <li>
          消費税 = <code className="rounded bg-canvas px-1 text-ink">Math.floor(小計 × 10 / 100)</code>。明細ごとではなく
          <strong className="text-ink">請求書単位・税率ごとに 1 回</strong>
          だけ端数処理する（適格請求書の端数処理ルールに準拠）。
        </li>
        <li>表示は <code className="rounded bg-canvas px-1 text-ink">Intl.NumberFormat(&apos;ja-JP&apos;)</code> で右寄せ・等幅数字。</li>
        <li>支払期限は「月末締め翌月末払い」を既定とし、発行月の翌月末日を自動設定。</li>
      </ul>
      <div className="rounded-xl bg-canvas p-3 font-mono text-xs leading-relaxed text-ink">
        例）小計 {formatYen(1_320_001)} → 税 {formatYen(132_000)}（132,000.1 を切り捨て）→ 合計 {formatYen(1_452_001)}
      </div>
    </Section>
  );
}

const ADRS = [
  {
    t: "永続化を Repository で抽象化する",
    c: "デモは静的ホスティングで完結させたいが、本番では API/DB が必須。",
    d: "非同期の Repository インターフェースを定義し、LocalStorage 実装を注入。保存形式に schemaVersion とマイグレーションを持たせる。",
    r: "画面を変えずにバックエンドを差し替え可能。マイグレーションはユニットテストで担保。",
  },
  {
    t: "ステータス遷移をドメイン層の状態機械で一元管理",
    c: "ボタンの出し分けを画面ごとに書くと、不正な遷移（商談中→入金済など）が紛れ込みやすい。",
    d: "遷移表と canTransition() をドメイン層に置き、UI は候補と理由を問い合わせるだけにする。請求済・入金済は業務操作経由でのみ到達可能。",
    r: "遷移ルールの変更が 1 ファイルで完結し、テストで網羅できる。",
  },
  {
    t: "「期限超過」は保存せず導出する",
    c: "期限超過をステータスとして保存すると、日次バッチや更新漏れによる不整合が起きる。",
    d: "永続化するのは issued / paid のみ。表示時に支払期限と今日の日付から overdue を算出。",
    r: "バッチ不要で常に正しい。API 化してもクエリ条件で同じ判定が可能。",
  },
  {
    t: "請求書の明細は発行時のスナップショットとして保存",
    c: "発行後に見積明細を編集すると、送付済み請求書の金額が変わってしまう。",
    d: "請求書発行時に明細をコピーし、小計・税・合計も確定値として保存。",
    r: "帳票の再現性と監査性を確保。見積の修正は請求書に影響しない。",
  },
  {
    t: "グラフは依存ライブラリを使わず SVG/CSS で実装",
    c: "必要なのは単一系列の棒グラフのみで、グラフライブラリはバンドルサイズに対して過剰。",
    d: "軽量なカスタム SVG で描画し、ホバー/フォーカスで数値を表示、スクリーンリーダー向けに表データも併記。",
    r: "初期表示が軽く、デザイントークンと完全に一致した見た目を維持できる。",
  },
];

function Adr() {
  return (
    <Section id="adr" n={7} title="設計判断（ADR）">
      <ol className="space-y-2.5">
        {ADRS.map((a, i) => (
          <li key={a.t} className="rounded-xl bg-canvas p-3.5">
            <p className="text-[13px] font-semibold text-ink">
              ADR-{String(i + 1).padStart(3, "0")}：{a.t}
            </p>
            <dl className="mt-1.5 grid gap-1 text-xs sm:grid-cols-[56px_1fr]">
              <dt className="font-medium text-ink-subtle">背景</dt>
              <dd>{a.c}</dd>
              <dt className="font-medium text-ink-subtle">決定</dt>
              <dd>{a.d}</dd>
              <dt className="font-medium text-ink-subtle">結果</dt>
              <dd>{a.r}</dd>
            </dl>
          </li>
        ))}
      </ol>
    </Section>
  );
}

const PRODUCTION: [string, string, number][] = [
  ["認証・認可", "SSO / 多要素認証、セッション管理、権限マトリクスの API 側強制", 1.0],
  ["マルチテナント分離", "テナント ID による行レベルセキュリティ、テナント管理・招待フロー", 1.5],
  ["RDB 設計・API 実装", "PostgreSQL のスキーマ設計とマイグレーション、HttpRepository への差し替え、楽観ロック", 2.0],
  ["監査ログ", "誰が・いつ・何を変更したかの追記型ログ、改ざん防止、閲覧・検索画面", 0.75],
  ["会計ソフト連携", "仕訳データの CSV / API 連携、勘定科目・取引先マッピング", 1.0],
  ["請求書 PDF・送付", "適格請求書の記載要件対応、PDF 生成、メール送付、電子帳簿保存", 1.0],
  ["通知・リマインド", "支払期限前・期限超過のメール/チャット通知、督促テンプレート", 0.5],
  ["品質保証", "E2E テスト、負荷試験、脆弱性診断と対応", 1.0],
  ["インフラ・運用", "CI/CD、ステージング環境、監視・アラート、バックアップと復旧手順", 0.75],
];

function Production() {
  const total = PRODUCTION.reduce((s, [, , m]) => s + m, 0);
  return (
    <Section id="production" n={8} title="本番化する場合の追加作業と概算工数">
      <SpecTable
        head={["項目", "内容", "概算"]}
        numCols={[2]}
        rows={[
          ...PRODUCTION.map(([a, b, m]) => [a, b, `${m} 人月`]),
          [<span key="t" className="font-semibold">合計</span>, "", <span key="v" className="font-semibold text-ink">{total.toFixed(1)} 人月</span>],
        ]}
      />
      <p className="text-xs text-ink-subtle">
        ※ 1 人月 ≒ 160 時間。要件定義・UI 改修の規模、既存システム連携の有無により ±30% 程度変動します。2 名体制で約 5〜6 ヶ月を想定。
      </p>
    </Section>
  );
}
