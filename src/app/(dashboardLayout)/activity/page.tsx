"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ActivityFeed } from "@/features/activities";

export default function ActivityPage() {
  return (
    <AuthGuard>
      {/* UI-ACT-F1: let the workspace claim the shell's remaining height so the
          timeline and scope rail align to the desktop viewport. The shell itself
          is unchanged. */}
      <DashboardShell activeTab="history" className="[&_[data-layout-main]]:grow" hideHeader>
        <ActivityFeed />
      </DashboardShell>
    </AuthGuard>
  );
}
