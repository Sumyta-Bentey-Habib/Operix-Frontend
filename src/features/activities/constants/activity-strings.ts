import type { UserRole } from "@/types/auth";

export const ACTIVITY_STRINGS = {
  pageTitle: "Activity Feed",
  pageSubtitle:
    "Review actions, approvals, assignments, updates, and audit events within your authorized scope.",
  loading: "Loading Activity...",
  retry: "Retry",
  filters: {
    groupLabel: "Activity filters",
    exactActionLabel: "Exact action",
    exactActionPlaceholder: "Exact action e.g. TASK_SUBMITTED",
    entityTypeLabel: "Entity type",
    allEntityTypes: "All Entity Types",
    actorReferenceLabel: "Actor Reference",
    actorReferencePlaceholder: "Actor reference (public ID)",
    fromLabel: "From",
    toLabel: "To",
    anyDate: "Any date",
    noDateSelected: "No date selected",
    clear: "Clear",
    clearDateTime: "Clear date and time",
    calendarHint: "Date and time use your local timezone (24-hour).",
    timeGroupLabel: "time (24-hour)",
    hourLabel: "hour (24-hour)",
    minuteLabel: "minute",
    apply: "Apply",
    reset: "Reset",
  },
  scope: {
    panelTitle: "Activity scope",
    panelSubtitle: "Visibility is enforced by the backend for your role and current scope.",
    roleLabel: "Role",
    queryTitle: "Current query",
    noFilters: "No filters applied.",
    filterLabels: {
      action: "Exact action",
      entityType: "Entity type",
      actorId: "Actor reference",
      from: "From",
      to: "To",
    },
    resultsTitle: "Results",
    recordsSuffix: "records",
    pageLabel: "Page",
    ofLabel: "of",
    unavailable: "Unavailable",
    loading: "Loading...",
    footerNote:
      "Records are read-only audit entries. Target links open only when a supported destination exists.",
  },
  item: {
    viewTarget: "View Target",
  },
  empty: {
    title: "No activities found",
    message: "No activity records are available in your current scope.",
    filteredTitle: "No matching activities",
    filteredMessage:
      "No activity records match the current filters. Adjust them or reset to view all available records.",
    resetFilters: "Reset filters",
  },
  error: {
    title: "Unable to load activity",
  },
  pagination: {
    label: "Activity pagination",
    previous: "Previous",
    next: "Next",
    showing: "Showing",
    of: "of",
    records: "records",
    page: "Page",
  },
} as const;

export const ACTIVITY_ROLE_LABELS: Readonly<Record<UserRole, string>> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  MEMBER: "Member",
};

export const ACTIVITY_ROLE_DESCRIPTIONS: Readonly<Record<UserRole, string>> = {
  SUPER_ADMIN: "Organization-wide activity across all records.",
  ADMIN:
    "Activity involving your assigned teams, their members and tasks, your reports, and team inventory.",
  MEMBER:
    "Your own activity, your user record, tasks currently assigned to you, and your inventory assignments.",
};
