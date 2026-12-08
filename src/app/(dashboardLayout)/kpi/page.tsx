"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PerformanceOverview } from "@/features/performance";

export default function KpiPage() {
  return (
    <AuthGuard>
      <DashboardShell activeTab="kpi" className="[&_[data-layout-main]]:grow" hideHeader>
        <PerformanceOverview />
      </DashboardShell>
    </AuthGuard>
  );
}
