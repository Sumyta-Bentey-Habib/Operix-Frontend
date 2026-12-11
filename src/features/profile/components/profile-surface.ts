import { formatDisplayDate } from "@/utils/date";
import type { UserRole, UserStatus } from "@/types/auth";
import type { UserProfile } from "../types/profile.types";

/**
 * USER-PROFILE-F1 shared Tailwind surfaces.
 *
 * Tailwind utilities live in TSX only; no CSS Module is added or edited.
 */
export const profilePanel =
  "min-w-0 rounded-[12px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

export const profileCard = profilePanel + " p-4 sm:p-5";

export const profileControl =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] border border-line bg-field px-3 text-[13px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

export const profilePrimaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[9px] border border-brand bg-brand px-3.5 text-[13px] font-semibold text-ink-onbrand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

export const profileField =
  "min-h-10 w-full rounded-[9px] border border-line bg-field px-3 text-[13px] text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const ROLE_SHORT_LABEL: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  MEMBER: "Member",
};

export const STATUS_META: Record<
  UserStatus,
  { label: string; dot: string; text: string; chip: string }
> = {
  ACTIVE: {
    label: "Active",
    dot: "bg-positive",
    text: "text-positive",
    chip: "border-positive/35 bg-positive/10 text-positive",
  },
  INACTIVE: {
    label: "Inactive",
    dot: "bg-caution",
    text: "text-caution",
    chip: "border-caution/35 bg-caution/10 text-caution",
  },
  SUSPENDED: {
    label: "Suspended",
    dot: "bg-critical",
    text: "text-critical",
    chip: "border-critical/35 bg-critical/10 text-critical",
  },
};

export const getProfileInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  const initials = parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase());
  return initials.join("");
};

export const getTeamSummary = (
  profile: Pick<UserProfile, "team" | "administeredTeams" | "role">,
): string => {
  if (profile.team) return profile.team.name;

  const [first, ...rest] = profile.administeredTeams;
  if (first) {
    return rest.length > 0 ? `${first.name} +${rest.length} more` : first.name;
  }

  if (profile.role === "SUPER_ADMIN") return "Organization-wide access";
  return "No team assigned";
};

const safeDate = (value: string): Date | null => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatProfileDate = (value: string): string => {
  const date = safeDate(value);
  return date ? formatDisplayDate(value) : "Unavailable";
};

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

export const formatActivityTimestamp = (value: string): string => {
  const date = safeDate(value);
  if (!date) return "Unavailable";

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  const time = timeFormatter.format(date);
  if (sameDay) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;
  return `${formatDisplayDate(value)}, ${time}`;
};

export const roleNeedsAdministration = (role: UserRole): boolean =>
  role === "SUPER_ADMIN" || role === "ADMIN";
