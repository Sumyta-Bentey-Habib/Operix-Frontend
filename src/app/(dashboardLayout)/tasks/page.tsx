import { Suspense } from "react";
import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { TaskList } from "@/features/tasks/components/TaskList";

export default function TasksPage() {
  return (
    <AuthGuard>
      <DashboardShell activeTab="tasks" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN", "MEMBER"]}>
          <Suspense fallback={null}>
            <TaskList />
          </Suspense>
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
