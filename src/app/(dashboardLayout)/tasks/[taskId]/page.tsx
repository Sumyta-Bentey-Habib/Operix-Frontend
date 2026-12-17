import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { TaskDetails } from "@/features/tasks/components/TaskDetails";

import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";

export interface TaskDetailsPageProps {
  params: Promise<{
    taskId: string;
  }>;
}

export default async function TaskDetailsPage({ params }: TaskDetailsPageProps) {
  const { taskId } = await params;

  return (
    <AuthGuard>
      {/* UI-TASK-DETAIL-F1: claim the shell's remaining height so the Task
          workspace fills the desktop viewport like the approved reference. */}
      <DashboardShell
        activeTab="tasks"
        hideHeader
        title={TASK_DETAILS_STRINGS.eyebrow}
        className="[&_[data-layout-main]]:grow"
      >
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN", "MEMBER"]}>
          <TaskDetails taskId={taskId} />
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
