"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardAnalytics } from "@/features/dashboard";

export default function DashboardPage() {
  return (
    <AuthGuard>
      {/*
       * UI-LAYOUT-G1: the content column is allowed to take the shell's remaining
       * height, so the analytical and lower rows can share the surplus instead of
       * ending above the viewport with a dead band beneath them. The opt-in lives
       * on this page, not in the shared shell, so no other route changes height.
       */}
      <DashboardShell activeTab="dashboard" className="[&_[data-layout-main]]:grow" hideHeader>
        <DashboardAnalytics />
      </DashboardShell>
    </AuthGuard>
  );
}
