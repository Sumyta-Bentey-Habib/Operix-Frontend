import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { TeamDetails } from "@/features/teams/components/TeamDetails";

export interface TeamDetailsPageProps {
  params: Promise<{
    teamId: string;
  }>;
}

export default async function TeamDetailsPage({ params }: TeamDetailsPageProps) {
  const { teamId } = await params;

  return (
    <AuthGuard>
      {/* UI-TEAM-DETAIL-F1: claim the shell's remaining height and remove the
          redundant DashboardHeader so the Team workspace owns its own header. */}
      <DashboardShell activeTab="teams" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
          <TeamDetails teamId={teamId} />
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
