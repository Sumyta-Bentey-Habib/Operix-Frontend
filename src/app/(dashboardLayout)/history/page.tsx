"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ActivityFeed } from "@/features/activities";

export default function HistoryPage() {
  return (
    <AuthGuard>
      <DashboardShell activeTab="history" className="[&_[data-layout-main]]:grow" hideHeader>
        <ActivityFeed />
      </DashboardShell>
    </AuthGuard>
  );
}
