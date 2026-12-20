import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { MemberList } from "@/features/members/components/MemberList";

export default function MembersPage() {
  return (
    <AuthGuard>
      {/* UI-LAYOUT-G1: opt this route into the shell's remaining height only. */}
      <DashboardShell activeTab="members" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
          <MemberList />
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
