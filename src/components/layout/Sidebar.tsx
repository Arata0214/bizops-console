"use client";

import { ChevronsLeft, ChevronsRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROLE_LABEL } from "@/domain/permissions";
import { DEMO_USERS, useStore } from "@/lib/store";
import { cn } from "@/components/ui/cn";
import { LogoMark } from "./Logo";
import { isActivePath, NAV_ITEMS } from "./nav";

export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="メインメニュー" className="flex flex-col gap-0.5 px-2.5">
      {NAV_ITEMS.map((item) => {
        const active = isActivePath(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={cn(
              "group/nav relative flex h-9 items-center gap-3 rounded-lg text-sm transition-colors focus-visible:outline-offset-0",
              collapsed ? "justify-center px-0" : "px-3",
              active ? "bg-sidebar-active font-medium text-white" : "text-sidebar-fg hover:bg-white/[0.04] hover:text-zinc-200",
            )}
          >
            {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-accent" aria-hidden />}
            <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
            {!collapsed && <span className="truncate">{item.label}</span>}
            {collapsed && (
              <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-md bg-zinc-800 px-2 py-1 text-xs text-white shadow-pop group-hover/nav:block group-focus-visible/nav:block">
                {item.label}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function CurrentUser({ collapsed = false }: { collapsed?: boolean }) {
  const { role } = useStore();
  const user = DEMO_USERS[role];
  return (
    <div className={cn("flex items-center gap-2.5", collapsed && "justify-center")} title={collapsed ? `${user.name}（${ROLE_LABEL[role]}）` : undefined}>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-active text-xs font-semibold text-zinc-200">{user.name.slice(0, 1)}</span>
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px] font-medium text-zinc-200">{user.name}</span>
          <span className="block truncate text-[11px] text-sidebar-fg">{ROLE_LABEL[role]}・{user.title}</span>
        </span>
      )}
    </div>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col bg-sidebar transition-[width] duration-200 ease-out lg:flex",
        collapsed ? "w-[60px]" : "w-[240px]",
      )}
      aria-label="サイドバー"
    >
      <div className={cn("flex h-14 items-center gap-2.5", collapsed ? "justify-center" : "px-5")}>
        <LogoMark />
        {!collapsed && (
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-white">BizOps Console</span>
            <span className="block text-[10px] text-sidebar-fg">案件・顧客・請求管理</span>
          </span>
        )}
      </div>
      <div className="mt-3 flex-1 overflow-y-auto">
        <SidebarNav collapsed={collapsed} />
      </div>
      <div className="flex flex-col gap-3 border-t border-sidebar-line p-3">
        <CurrentUser collapsed={collapsed} />
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "サイドバーを展開" : "サイドバーを折りたたむ"}
          aria-expanded={!collapsed}
          className={cn(
            "flex h-8 items-center gap-2 rounded-lg text-xs text-sidebar-fg hover:bg-white/[0.05] hover:text-zinc-200",
            collapsed ? "justify-center" : "px-2.5",
          )}
        >
          {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          {!collapsed && "折りたたむ"}
        </button>
      </div>
    </aside>
  );
}
