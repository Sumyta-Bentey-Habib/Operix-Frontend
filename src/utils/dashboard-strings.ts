export const DASHBOARD_STRINGS = {
  hero: {
    /**
     * Page introduction (UI-D05-VP1).
     *
     * The approved reference opens with a greeting, not a title. The heading is
     * assembled at render time from the authenticated profile name plus the
     * viewer's local hour, so the words live here without the strings file ever
     * touching a clock. The subtitle states only the scope the backend already
     * applies: GLOBAL for a Super Admin, the assigned teams for an Admin, and
     * the viewer's own work for a Member.
     */
    greeting: {
      morning: "Good morning",
      afternoon: "Good afternoon",
      evening: "Good evening",
      fallback: "Hello",
      /** Decorative only, so the h1 text stays clean for assistive technology. */
      wave: "👋",
      subtitle: {
        superAdmin: "Here's what's happening across Operix today.",
        admin: "Here's what's happening across your assigned teams today.",
        member: "Here's what's happening with your work today.",
      },
    },
    askOperix: "Ask Operix",
    asOfLabel: "As of",
    asOfUnavailable: "Snapshot date unavailable",
  },
  /**
   * Single source of truth for the "not provided / not computable" placeholder.
   * A missing or mathematically unavailable value must never be rendered as a
   * measured zero. `dashboard-format.ts` exposes `isDashboardUnavailable` so the
   * KPI renderers can detect this value without guessing from falsy checks.
   */
  unavailable: {
    value: "—",
    explanation: "Not available in this overview",
  },
  roles: {
    superAdmin: "Super Admin / Chief",
    admin: "Admin",
    member: "Member / Staff",
  },
  sections: {
    overviewTitle: "Overview",
    workloadTitle: "Workload",
    workloadDesc: "Current workload distribution and team capacity.",
    directDataStreamNotice:
      "Direct Operational Data Stream - Exposed directly to eliminate manual spreadsheet collection & calculations.",
    emptyOverviewTitle: "Overview information is unavailable right now.",
    emptyOverviewMessage:
      "The Dashboard overview could not be loaded. Nothing has been changed - try refreshing.",
    emptyWorkloadTitle: "Workload information is unavailable right now.",
    emptyWorkloadMessage:
      "Current workload could not be loaded. Nothing has been changed - try refreshing.",
    trendUnavailable:
      "Completion trend is unavailable right now. Overview metrics are still current.",
    workloadUnavailable: "Workload data is unavailable right now. Priority figures are not shown.",
    retry: "Try again",
  },
  aiBrief: {
    title: "AI Operations Brief",
    subtitle: "A concise advisory summary of the authorized Dashboard snapshot.",
    advisory: "Advisory only",
    period: (days: number) => `Based on the selected ${days}-day period`,
    generate: "Generate Brief",
    refresh: "Refresh Brief",
    generating: "Generating...",
    emptyTitle: "Generate an operations brief",
    emptyMessage:
      "Review priorities, workload observations, trends, and suggested next actions without changing any workflow data.",
    priorities: "Priorities",
    workload: "Workload observations",
    trends: "Completion trend",
    reporting: "Management reporting",
    nextActions: "Suggested next actions",
    limitations: "Limitations",
    confidence: "Confidence",
    generated: "Generated",
  },
  cards: {
    activeWorkload: "Active Workload",
    operationalScope: "Operational Scope",
    managedScope: "Managed Scope",
    completionRate: "Completion Rate",
    managementReports: "Management Reports",
    mySubmittedReports: "My Submitted Reports",
    myActiveTasks: "My Active Tasks",
    taskQuality: "Task Quality",
    myPerformance: "My Performance",
    unreadAlerts: "Unread Alerts",
  },
  /**
   * Executive task-health row (UI-D05-VP5-A).
   *
   * These four labels are the reference's executive KPI row. They describe the
   * complete task population for the viewer's own scope, so `totalTasks` is the
   * only label that changes per role: a Member sees "My Total Tasks" because
   * "Total Tasks" on their dashboard could be read as organization-wide. The
   * other three are unambiguous on every dashboard.
   */
  executive: {
    totalTasks: "Total Tasks",
    myTotalTasks: "My Total Tasks",
    completed: "Completed",
    inProgress: "In Progress",
    overdue: "Overdue",
    scopeOrganization: "Across the organization",
    scopeTeam: "Across your teams",
    scopeSelf: "Across your tasks",
    detailsSummary: "Operational details",
    detailsHint: "Full operational metrics and breakdowns",
    /**
     * Previous-period comparison captions (UI-DASH-S4).
     *
     * Three distinct states must never be conflated: a measured baseline of
     * zero ("0 / 7-day baseline"), a measured positive baseline (a percentage
     * versus the window), and a comparison that is still loading or failed
     * ("No history"). Only the first two are real measurements.
     */
    comparison: {
      versusWindow: (days: number) => `vs last ${days} days`,
      baselineWindow: (days: number) => `${days}-day baseline`,
      noHistory: "No history",
      noHistoryExplanation: "Comparison history is unavailable right now.",
    },
  },
  badges: {
    quality: "Quality",
    efficiency: "Efficiency",
    reports: "Reports",
    score: "Score",
    inbox: "Inbox",
    awaitingData: "Awaiting Data",
    totalPrefix: "Total:",
    pendingPrefix: "Pending:",
  },
  metrics: {
    totalTasks: "Total Tasks",
    activeTasks: "Active Tasks",
    completedTasks: "Completed Tasks",
    overdueTasks: "Overdue Tasks",
    cancelledTasks: "Cancelled Tasks",
    reviewQueue: "Review Queue",
    scopedTeams: "Scoped Teams",
    totalTeams: "Total Teams",
    totalAdmins: "Total Admins",
    totalMembers: "Total Members",
    people: "People",
    dueSoon: "Due Soon",
    revisionRequired: "Revision Required",
    onTimeRate: "On Time Rate",
    averageCompletion: "Average Completion",
    reportsNeedingRevision: "Reports Needing Revision",
    revisionRequiredTasks: "Revision Required Tasks",
    draftReports: "Draft Reports",
  },
  charts: {
    activeTasksByPriority: "Active Tasks by Priority",
    activePrioritySubtitle: "Urgency distribution across active workload",
    priorityLoading: "Loading priority data…",
    priorityUnavailable: "Priority data is unavailable right now.",
    reportsUnavailable: "Report status data is unavailable right now.",
    managementReportsBreakdown: "Management Reports Breakdown",
    managementReportsSubtitle: "This month's workflow progress across reports",
    taskStatusDistribution: "Task Status Distribution",
    taskStatusSubtitle: "Volume proportion by status",
    /**
     * UI-D05-B: shown when no complete status distribution exists for the viewer.
     * It must not be replaced with a sample-derived count or an empty ring.
     */
    taskStatusUnavailable:
      "A complete status distribution is unavailable for your scope right now.",
    completionTrends: "Completion Trends",
    completionTrendsSubtitle: "Task completion velocity across recent period",
    /**
     * Centre caption of the Task Status donut (UI-D05-C3-B6). It read "TOTAL ITEMS"
     * since C1c; every entry in that ring is a task, the accessible summary beside it
     * already says "N tasks", and the approved reference labels the same position
     * "Total Tasks". The word, not the number, is what changed.
     */
    totalItems: "Total Tasks",
    reportColumns: ["Status", "Reports", "Share"] as const,
    priorityColumns: ["Priority", "Tasks", "Share"] as const,
    tasksCompletedWindow: "tasks completed in selected window",
    noTrendBucketsTitle: "No trend buckets",
    noTrendBucketsMessage: "No completion trend buckets returned.",
    noCompletionsPeriod: "No tasks completed in this period.",
    /**
     * UI-D05-VP1: the zero state speaks about the product, not the chart. The
     * previous sentence described "daily velocity bars" and how they populate,
     * which is implementation language a Member or Admin cannot act on.
     */
    trendEmptyNotice: "Completed tasks will appear here.",
    trendPeriodAria: "Completion Trend period",
    completionChartAria: "Completion trends chart",
  },
  /**
   * Top Contributors (UI-D05-C3-B3). Every count here is a completed-task count
   * ranked by the backend; there is no percentage or composite score wording,
   * because no such value exists in the contract.
   */
  topContributors: {
    title: "Top Contributors",
    subtitle: (days: number) => `Tasks completed in the last ${days} days`,
    definition: "Ranked by completed tasks",
    eligible: (count: number) => `${count} eligible`,
    selfTitle: "Your Contribution",
    selfSubtitle: (days: number) => `Your completed work in the last ${days} days`,
    completedTasks: "Completed tasks",
    onTimeCompleted: "On time",
    completedWithDeadline: "With deadline",
    revisionsRequested: "Revisions requested",
    completedUnit: "completed",
    loading: "Loading top contributors...",
    loadingSelf: "Loading your contribution...",
    emptyTitle: "No contributors yet for this period.",
    emptyMessage: "Contributors appear here once a task is completed in this window.",
    selfEmpty: "You have not completed a task in this period yet.",
    unavailable: "Top contributors are unavailable right now.",
    unavailableSelf: "Your contribution is unavailable right now.",
    retry: "Try again",
    inactive: "Not currently active",
    ariaLabel: "Top 3 contributors by completed tasks",
    selfAriaLabel: "Your contribution summary",
  },
  activities: {
    recentActivityTitle: "Recent Activity",
    recentActivitySubtitle: "Real-time updates across the workspace",
    viewAllActivity: "View all Activity",
    noRecentActivityTitle: "No recent activity",
    noRecentActivityMessage: "No activity records returned.",
  },
  notifications: {
    recentNotificationsTitle: "Recent Notifications",
    recentNotificationsSubtitle: "Workspace alerts and direct assignments",
    viewAllNotifications: "View all Notifications",
    noRecentNotificationsTitle: "No recent notifications",
    noRecentNotificationsMessage: "No notification records returned.",
  },
  units: {
    team: "Team",
    teams: "Teams",
    admin: "Admin",
    admins: "Admins",
    member: "Member",
    members: "Members",
    /*
     * "People" is the combined Admin + Member headcount label (UI-D04-A). The two
     * groups are reported separately in the card rows, so the headline must not
     * call the combined total "Members".
     */
    person: "Person",
    people: "People",
    revision: "Revision",
    revisions: "Revisions",
    task: "task",
    tasks: "tasks",
    min: "min",
  },
  symbols: {
    separatorBullet: " · ",
  },
  workload: {
    asOfPrefix: "Workload as of ",
    teamWorkloadHeading: "Team Workload",
    teamSummaryHeading: "Team Summary",
    noTeamWorkloadTitle: "No Team workload",
    noTeamWorkloadMessage: "No Team workload records were returned.",
    currentMember: "Current member",
    unassigned: "Unassigned",
    scopedTeam: "Scoped Team",
    table: {
      team: "Team",
      active: "Active",
      overdue: "Overdue",
      pending: "Pending",
      inProgress: "In Progress",
      completed: "Completed",
    },
  },
} as const;
