"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { StoreProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toast";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <StoreProvider>
        <AppShell>{children}</AppShell>
      </StoreProvider>
    </ToastProvider>
  );
}
