import type { ChatChannelVisibility, ChatParticipantRole } from "../types/connect.types";
import type { UserRole } from "@/types/auth";

const DAY_MS = 24 * 60 * 60 * 1_000;

export const getInitials = (name: string | null | undefined): string => {
  const value = (name ?? "").trim();
  if (!value) return "?";

  const initials = value
    .split(/\s+/)
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return initials || "?";
};

export const getRoleLabel = (role: UserRole | ChatParticipantRole | null | undefined): string => {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    case "MEMBER":
      return "Member";
    default:
      return "Member";
  }
};

export const getChannelRoleLabel = (role: ChatParticipantRole | null | undefined): string =>
  role === "ADMIN" ? "Channel admin" : "Member";

export const getVisibilityLabel = (visibility: ChatChannelVisibility): string => {
  switch (visibility) {
    case "ORGANIZATION":
      return "Organization";
    case "TEAM":
      return "Team";
    case "PRIVATE":
      return "Private";
    default:
      return visibility;
  }
};

export const getVisibilityDescription = (visibility: ChatChannelVisibility): string => {
  switch (visibility) {
    case "ORGANIZATION":
      return "Discoverable to everyone in the organization. Membership is required to read.";
    case "TEAM":
      return "Discoverable to current members of its Team. Membership is required to read.";
    case "PRIVATE":
      return "Invitation only. It is never discoverable or self-joinable.";
    default:
      return "";
  }
};

const isSameLocalDay = (left: Date, right: Date): boolean =>
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate();

/** Two ISO timestamps belong to the same rendered day bucket. */
export const isSameMessageDay = (leftIso: string, rightIso: string): boolean => {
  const left = new Date(leftIso);
  const right = new Date(rightIso);
  if (Number.isNaN(left.getTime()) || Number.isNaN(right.getTime())) return false;
  return isSameLocalDay(left, right);
};

const formatDay = (date: Date): string =>
  date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

/** "Today, 14 Dec 2026" only when the timestamp really is today. */
export const formatDaySeparator = (iso: string, now = new Date()): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  if (isSameLocalDay(date, now)) return `Today, ${formatDay(date)}`;

  const yesterday = new Date(now.getTime() - DAY_MS);
  if (isSameLocalDay(date, yesterday)) return `Yesterday, ${formatDay(date)}`;

  return formatDay(date);
};

export const formatMessageTime = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  return `${formatDay(date)}, ${formatMessageTime(iso)}`;
};

const GROUP_WINDOW_MS = 5 * 60 * 1_000;

/**
 * Consecutive messages from one author inside a short window read as one block,
 * exactly as the reference shows. The grouping is presentation only: every
 * message still carries its own timestamp and reaction set.
 */
export const shouldGroupWithPrevious = (
  current: { authorId: string; createdAt: string },
  previous: { authorId: string; createdAt: string } | null,
): boolean => {
  if (!previous) return false;
  if (current.authorId !== previous.authorId) return false;

  const currentAt = new Date(current.createdAt).getTime();
  const previousAt = new Date(previous.createdAt).getTime();

  if (Number.isNaN(currentAt) || Number.isNaN(previousAt)) return false;

  return Math.abs(currentAt - previousAt) <= GROUP_WINDOW_MS;
};

/** Message text is rendered as plain text, never as HTML. */
export const formatMessageBody = (body: string): string => body.replace(/\r\n/g, "\n");

export const formatSequence = (sequence: string | null | undefined): number => {
  if (!sequence) return 0;
  const parsed = Number.parseInt(sequence, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const compareSequence = (left: string, right: string): number =>
  formatSequence(left) - formatSequence(right);

export const buildTypingLabel = (names: string[]): string => {
  if (names.length === 0) return "";
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return `${names[0]} and ${names.length - 1} others are typing…`;
};

export const truncateText = (value: string, max: number): string =>
  value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1))}…`;

export const toDateInputValue = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Start of a local calendar day as an absolute ISO instant. */
export const localDayStartIso = (value: string): string | null => {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** End of a local calendar day as an inclusive absolute ISO instant. */
export const localDayEndIso = (value: string): string | null => {
  if (!value) return null;
  const date = new Date(`${value}T23:59:59.999`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};
