"use client";

import { use } from "react";
import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { TeamKpiDashboard } from "@/features/performance";

interface TeamPerformancePageProps {
  params: Promise<{
    teamId: string;
  }>;
}

export default function TeamPerformancePage({ params }: TeamPerformancePageProps) {
  const { teamId } = use(params);

  return (
    <AuthGuard>
      <DashboardShell activeTab="kpi" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard
          allowedRoles={["SUPER_ADMIN", "ADMIN"]}
          message="Team Performance is available to Super Admins and Admins."
        >
          <TeamKpiDashboard teamId={teamId} />
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
