import { FileQuestion } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-xl bg-white text-ink-subtle shadow-card">
        <FileQuestion className="size-5" aria-hidden />
      </div>
      <h1 className="text-lg font-semibold">ページが見つかりません</h1>
      <p className="mt-1 text-sm text-ink-subtle">URL が正しいかご確認ください。</p>
      <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white">
        ダッシュボードへ戻る
      </Link>
    </div>
  );
}
