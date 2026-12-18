import { BriefcaseBusiness, Building2, LayoutDashboard, ReceiptText, Settings, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/deals", label: "案件", icon: BriefcaseBusiness },
  { href: "/customers", label: "顧客", icon: Building2 },
  { href: "/invoices", label: "請求", icon: ReceiptText },
  { href: "/settings", label: "設定", icon: Settings },
];

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
