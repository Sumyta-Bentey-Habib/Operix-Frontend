import { Suspense } from "react";
import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { TaskList } from "@/features/tasks/components/TaskList";

export default function TasksPage() {
  return (
    <AuthGuard>
      {/*
       * UI-LAYOUT-G1: the workspace column is allowed to take the shell's
       * remaining height, so the table and the operational rail can share it
       * instead of ending above the viewport. `grid-rows` keeps the heading and
       * the KPI band at their own height and gives the remaining row the rest;
       * `min-height: auto` on the row still lets a long table scroll the page.
       */}
      <DashboardShell activeTab="tasks" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN", "MEMBER"]}>
          <Suspense fallback={null}>
            <TaskList />
          </Suspense>
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
