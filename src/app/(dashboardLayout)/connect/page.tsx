"use client";

import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ConnectWorkspace } from "@/features/connect";

export default function ConnectPage() {
  return (
    <AuthGuard>
      <DashboardShell activeTab="connect" title="Connect" hideHeader>
        <Suspense fallback={null}>
          <ConnectWorkspace />
        </Suspense>
      </DashboardShell>
    </AuthGuard>
  );
}
