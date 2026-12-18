import { DEAL_STATUS_LABEL } from "@/domain/dealStatus";
import { DEAL_STATUSES } from "@/domain/types";

/** 案件ステータスの状態機械図（軽量 SVG） */
export function StateDiagram() {
  const W = 760;
  const nodeW = 78;
  const nodeH = 38;
  const gap = (W - 16 - nodeW * 6) / 5;
  const y = 52;
  const x = (i: number) => 8 + i * (nodeW + gap);
  const cx = (i: number) => x(i) + nodeW / 2;
  const triggers = ["手動", "手動", "手動", "請求書発行", "入金消込"];
  const back = [
    { from: 1, to: 0, label: "差し戻し" },
    { from: 3, to: 2, label: "修正対応" },
  ];

  return (
    <div className="overflow-x-auto rounded-xl bg-white p-3 ring-1 ring-line-soft">
      <svg viewBox={`0 0 ${W} 168`} className="min-w-[560px]" role="img" aria-label="案件ステータスの遷移図：商談中から受注、進行中、納品、請求済、入金済へ順に遷移。受注から商談中、納品から進行中への差し戻しが可能。">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="#71717a" />
          </marker>
        </defs>
        {triggers.map((t, i) => {
          const auto = i >= 3;
          return (
            <g key={i}>
              <line x1={x(i) + nodeW + 3} y1={y + nodeH / 2} x2={x(i + 1) - 4} y2={y + nodeH / 2} stroke="#71717a" strokeWidth={1.5} strokeDasharray={auto ? "5 3" : undefined} markerEnd="url(#arrow)" />
              <text x={(x(i) + nodeW + x(i + 1)) / 2} y={y - 8} textAnchor="middle" fontSize={11} fill={auto ? "#18181b" : "#71717a"} fontWeight={auto ? 600 : 400}>
                {t}
              </text>
            </g>
          );
        })}
        {back.map((b) => {
          const sx = cx(b.from) - 10;
          const ex = cx(b.to) + 10;
          const by = y + nodeH + 4;
          return (
            <g key={b.label}>
              <path d={`M${sx} ${by} C ${sx} ${by + 46}, ${ex} ${by + 46}, ${ex} ${by + 3}`} fill="none" stroke="#a1a1aa" strokeWidth={1.25} markerEnd="url(#arrow)" />
              <text x={(sx + ex) / 2} y={by + 52} textAnchor="middle" fontSize={11} fill="#71717a">
                {b.label}
              </text>
            </g>
          );
        })}
        {DEAL_STATUSES.map((s, i) => {
          const active = s === "in_progress";
          const terminal = s === "paid";
          return (
            <g key={s}>
              <rect x={x(i)} y={y} width={nodeW} height={nodeH} rx={10} fill={terminal ? "#111113" : "#fff"} stroke={active ? "#2563eb" : terminal ? "#111113" : "#d4d4d8"} strokeWidth={active ? 1.5 : 1} />
              <text x={cx(i)} y={y + nodeH / 2 + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} fill={terminal ? "#fff" : "#18181b"}>
                {DEAL_STATUS_LABEL[s]}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-ink-subtle">
        <span>実線：画面のボタンで手動遷移</span>
        <span>破線：業務操作に連動して自動遷移（手動不可）</span>
        <span>入金済：終端状態</span>
      </p>
    </div>
  );
}
