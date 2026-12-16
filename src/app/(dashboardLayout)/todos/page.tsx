import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthGuard, PermissionGuard } from "@/components/auth";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { TodoList } from "@/features/todos";

export const metadata: Metadata = {
  title: "Todo List",
  description: "Session-scoped tasks and operational checklist for administrators.",
};

export default function AdminTodosPage() {
  return (
    <AuthGuard>
      {/* UI-TODO-F1: let the workspace claim the shell's remaining height on
          desktop so the checklist fills the viewport instead of ending above it.
          This is the same `[data-layout-main]:grow` opt-in Documents, Tasks,
          Reports and Admins use; the shell itself is unchanged. */}
      <DashboardShell activeTab="todos" className="[&_[data-layout-main]]:grow" hideHeader>
        <PermissionGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
          <Suspense fallback={null}>
            <TodoList />
          </Suspense>
        </PermissionGuard>
      </DashboardShell>
    </AuthGuard>
  );
}
