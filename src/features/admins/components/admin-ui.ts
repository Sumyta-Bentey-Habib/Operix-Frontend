import type { UserStatus } from "@/types/auth";

/**
 * Shared, page-local presentation tokens for the Admin edit and status dialogs.
 *
 * The backend `UpdateAdminDto` accepts only `name`, `employeeId` and
 * `designation`; `role`, `email`, `status` and Team ownership are read-only
 * here. Status is changed through its own endpoint.
 */
export const ADMIN_STATUSES: UserStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];

export const adminStatusLabel: Record<UserStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

export const adminStatusChip: Record<UserStatus, string> = {
  ACTIVE: "border-positive/40 bg-positive/12 text-positive",
  INACTIVE: "border-caution/40 bg-caution/12 text-caution",
  SUSPENDED: "border-critical/40 bg-critical/12 text-critical",
};

export const adminStatusDot: Record<UserStatus, string> = {
  ACTIVE: "bg-positive",
  INACTIVE: "bg-caution",
  SUSPENDED: "bg-critical",
};

export const adminStatusDescription: Record<UserStatus, string> = {
  ACTIVE: "Full login and operational access.",
  INACTIVE: "Login disabled. Access can be restored later.",
  SUSPENDED: "Login blocked. Access restricted until reactivated.",
};

export const adminInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export const adminRoleLabel = (role: string): string =>
  role === "SUPER_ADMIN" ? "Super Admin" : role.charAt(0) + role.slice(1).toLowerCase();

export const adminRoleChip =
  "inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand";
