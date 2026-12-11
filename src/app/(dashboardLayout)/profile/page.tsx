import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout";
import { ProfilePage } from "@/features/profile";

export const metadata: Metadata = {
  title: "Profile - Operix",
  description: "Review and update your Operix profile and account details.",
};

export default function ProfileRoute() {
  return (
    <AuthGuard>
      <DashboardShell
        activeTab="profile"
        className="[&_[data-layout-main]]:grow"
        title="Profile"
        hideHeader
      >
        <ProfilePage />
      </DashboardShell>
    </AuthGuard>
  );
}
