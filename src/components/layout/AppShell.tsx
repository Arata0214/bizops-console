"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Drawer } from "@/components/ui/Overlay";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useStore } from "@/lib/store";
import { DemoBar } from "./DemoBar";
import { LogoMark } from "./Logo";
import { RoleBanner } from "./RoleBanner";
import { CurrentUser, Sidebar, SidebarNav } from "./Sidebar";
import { SpecDrawer } from "./SpecDrawer";

const COLLAPSE_KEY = "bizops-console:sidebar-collapsed";

interface Shell {
  openSpec: (section?: string) => void;
  requestReset: () => void;
}
const ShellContext = createContext<Shell | null>(null);
export function useShell(): Shell {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used within AppShell");
  return ctx;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data, resetData } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [spec, setSpec] = useState<{ open: boolean; section?: string }>({ open: false });
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      window.localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  const openSpec = useCallback((section?: string) => setSpec({ open: true, section }), []);
  const requestReset = useCallback(() => setConfirmReset(true), []);

  return (
    <ShellContext.Provider value={{ openSpec, requestReset }}>
      <div className="flex h-dvh flex-col">
        <a href="#main" className="sr-only z-[80] rounded-lg bg-white px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          本文へスキップ
        </a>
        <DemoBar onOpenSpec={() => openSpec()} onReset={requestReset} />

        {/* モバイル: 上部ダークバー */}
        <header className="flex h-12 shrink-0 items-center gap-3 bg-sidebar px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="メニューを開く"
            aria-expanded={mobileOpen}
            className="grid size-9 place-items-center rounded-lg text-zinc-200 hover:bg-white/[0.06]"
          >
            <Menu className="size-5" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <LogoMark className="size-6" />
            <span className="text-sm font-semibold text-white">BizOps Console</span>
          </Link>
        </header>

        <div className="flex min-h-0 flex-1">
          <Sidebar collapsed={collapsed} onToggle={toggle} />
          <main id="main" className="relative min-w-0 flex-1 overflow-y-auto" tabIndex={-1}>
            <RoleBanner />
            <div className="mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
              {data ? (
                children
              ) : (
                <PageSkeleton />
              )}
            </div>
          </main>
        </div>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="メインメニュー" side="left" widthClass="w-[272px] max-w-[85vw]" dark hideHeader>
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center gap-2.5 px-5">
            <LogoMark />
            <span className="text-sm font-semibold text-white">BizOps Console</span>
          </div>
          <div className="mt-2 flex-1">
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="border-t border-sidebar-line p-4">
            <CurrentUser />
          </div>
        </div>
      </Drawer>

      <SpecDrawer open={spec.open} section={spec.section} onClose={() => setSpec({ open: false })} />

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="デモデータをリセットしますか？"
        message="このブラウザに保存された案件・顧客・請求・設定をすべて初期状態に戻します。日付は今日を基準に再生成され、見どころガイドも再表示されます。"
        confirmLabel="リセットする"
        onConfirm={() => void resetData()}
      />
    </ShellContext.Provider>
  );
}
