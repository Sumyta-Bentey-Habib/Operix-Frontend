import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { TeamList } from "@/features/teams/components/TeamList";

export default function TeamsPage() {
  return (
    <AuthGuard>
      <DashboardShell activeTab="teams" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
          <TeamList />
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
