"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DocumentsPage } from "@/features/documents";

export default function DocumentsPageRoute() {
  return (
    <AuthGuard>
      {/* UI-DOCS-F1-R2: let the workspace claim the shell's remaining height so
          the table grows into taller viewports instead of ending above them.
          This is the same `[data-layout-main]:grow` opt-in Tasks, Reports and
          Admins use; the shell itself is unchanged. */}
      <DashboardShell activeTab="documents" className="[&_[data-layout-main]]:grow" hideHeader>
        <DocumentsPage />
      </DashboardShell>
    </AuthGuard>
  );
}
