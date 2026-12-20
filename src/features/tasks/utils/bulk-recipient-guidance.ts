import type { BulkEligibilityReason, BulkRecipientCounts } from "../types/task.types";

export interface BulkRecipientGuidanceLink {
  href: string;
  label: string;
}

export interface BulkRecipientGuidance {
  tone: "info" | "success" | "warning" | "error";
  title: string;
  message: string;
  links: BulkRecipientGuidanceLink[];
}

const LINKS = {
  admins: { href: "/admins", label: "Open Admins" },
  teams: { href: "/teams", label: "Open Teams" },
  members: { href: "/members", label: "Open Members" },
} as const;

const plural = (count: number, singular: string) => `${count} ${singular}${count === 1 ? "" : "s"}`;

/** Human summary of an eligible recipient set. */
export const formatBulkRecipientSummary = (counts: BulkRecipientCounts): string => {
  const base = `${plural(counts.admins, "Admin")} and ${plural(counts.members, "Member")}`;
  return counts.teamlessMembers > 0
    ? `${base}, including ${plural(counts.teamlessMembers, "Teamless Member")}`
    : base;
};

/** Bounded reviewer summary. Identifiers stay out of this human-facing text. */
export const formatBulkReviewerSummary = (
  reviewers: { recipientCount: number }[],
  truncated: boolean,
): string => {
  const tasks = reviewers.reduce((total, reviewer) => total + reviewer.recipientCount, 0);
  return `${plural(reviewers.length, "independent reviewer")} will review ${plural(tasks, "Task")}${
    truncated ? " (some reviewers are not shown)" : ""
  }.`;
};

/**
 * Actionable guidance for one eligibility reason. Shared by the preflight
 * panel and the create-time error so both surfaces say the same thing.
 */
export const getBulkRecipientGuidance = (input: {
  reason: BulkEligibilityReason | string;
  counts: BulkRecipientCounts;
}): BulkRecipientGuidance => {
  switch (input.reason) {
    case "NO_ACTIVE_RECIPIENTS":
      return {
        tone: "warning",
        title: "No active recipients yet",
        message:
          "Everyone cannot be assigned because there are no active Admins or Members. Create an Admin, create a Team, and add Members, then try again.",
        links: [LINKS.admins, LINKS.teams, LINKS.members],
      };
    case "MEMBER_WITHOUT_ACTIVE_REVIEWER":
      return {
        tone: "warning",
        title: `${plural(input.counts.blocked, "Member")} without an active Team Admin`,
        message: `Review-required Tasks need an active Team Admin. ${plural(input.counts.blocked, "active Member")} ${input.counts.blocked === 1 ? "has" : "have"} no eligible reviewer. Assign ${input.counts.blocked === 1 ? "this Member" : "these Members"} to a Team whose Admin is active, or deactivate ${input.counts.blocked === 1 ? "the account" : "the accounts"}, then try again.`,
        links: [LINKS.members, LINKS.teams],
      };
    case "INDEPENDENT_REVIEWER_UNAVAILABLE":
      return {
        tone: "warning",
        title: "No independent reviewer available",
        message:
          "Your own Task and every Teamless Member need a Super Admin reviewer. Add another active Super Admin, then try again.",
        links: [LINKS.admins],
      };
    case "TEAM_WITHOUT_ACTIVE_ADMIN":
      return {
        tone: "warning",
        title: "Team has no active Admin",
        message:
          "The selected Team has no active Admin, so its Members have no reviewer. Assign an active Admin to the Team, then try again.",
        links: [LINKS.teams, LINKS.admins],
      };
    case "TEAM_UNAVAILABLE":
      return {
        tone: "warning",
        title: "Team unavailable",
        message:
          "The selected Team is no longer available. Choose a different Team, then try again.",
        links: [LINKS.teams],
      };
    default:
      return {
        tone: "warning",
        title: "Recipients unavailable",
        message:
          "Recipient eligibility could not be confirmed. Review Teams and Members, then try again.",
        links: [LINKS.teams, LINKS.members],
      };
  }
};
