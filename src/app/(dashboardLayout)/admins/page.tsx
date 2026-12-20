import type { Metadata } from "next";
import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminList } from "@/features/admins/components/AdminList";

export const metadata: Metadata = {
  title: "Admins - Operix",
  description: "Manage Operix Admin accounts.",
};

export default function AdminsPage() {
  return (
    <AuthGuard>
      {/*
       * UI-ADMIN-P1-R1: let the workspace claim the shell's remaining height so
       * the review panel reaches the bottom of the usable page instead of
       * leaving dead space below it in the empty state. This is the same
       * `[data-layout-main]:grow` opt-in the Tasks and Reports pages already
       * use; the shell itself is unchanged. `min-height: auto` on the flex item
       * still lets a long registration list scroll the document.
       */}
      <DashboardShell activeTab="admins" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN"]}>
          <AdminList />
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
