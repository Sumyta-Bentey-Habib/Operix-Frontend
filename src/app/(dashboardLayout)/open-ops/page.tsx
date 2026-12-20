"use client";

import { Suspense } from "react";
import { AuthGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { OpenOpsWorkspace } from "@/features/open-ops";

export default function OpenOpsPage() {
  return (
    <AuthGuard>
      <DashboardShell
        activeTab="open-ops"
        title="Open Ops"
        hideHeader
        className="h-dvh overflow-hidden [&>div]:h-full [&>div]:min-h-0 [&_[data-layout-content-column]]:min-h-0 [&_[data-layout-content-column]]:overflow-hidden [&_[data-layout-main]]:min-h-0 [&_[data-layout-main]]:flex-1 [&_[data-layout-main]]:overflow-hidden"
      >
        <Suspense fallback={null}>
          <OpenOpsWorkspace />
        </Suspense>
      </DashboardShell>
    </AuthGuard>
  );
}
