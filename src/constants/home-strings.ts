/**
 * Public homepage copy and illustrative preview metadata.
 * Centralized so marketing content stays consistent and testable.
 */

import { APP_STRINGS } from "./strings";

export const HOME_STRINGS = {
  brand: {
    homeAriaLabel: "Operix — Home",
    wordmark: APP_STRINGS.appName,
    tagline: APP_STRINGS.appTagline,
  },
  skipLink: "Skip to main content",
  nav: {
    label: "Primary navigation",
    mobileLabel: "Mobile primary navigation",
    product: "Product",
    features: "Features",
    howItWorks: "How It Works",
    signIn: "Sign In",
    requestAccess: "Request Portal Access",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
  },
  hero: {
    titleLine1: "Turn work into",
    titleMeasurable: "measurable",
    titleProgress: "progress.",
    subtitle: "One workspace for tasks, teams, performance and operational decisions.",
    primaryCta: "Request Portal Access",
    secondaryCta: "Explore Platform",
    previewAlt:
      "Illustrative Operix Main Dashboard preview showing the application sidebar, greeting, overdue attention banner, Total Tasks, Completed, In Progress and Overdue metrics, Top Contributors, Completion Trends, Task Status Distribution, Management Reports Breakdown and Recent Activity.",
    previewCaption: "Illustrative product preview — not live operational data.",
  },
  platform: {
    eyebrow: "Platform",
    title: "One place.",
    accent: "Every moving part.",
    description: "Bring work, people and performance into a single operational workspace.",
    tasksAlt:
      "Illustrative Operix Tasks workspace showing the application sidebar, task summary cards, search and filters, task table with priority, status, assigned member, creator, team, due date and overdue columns, operational insight panels, and the Task Assignment dialog.",
    tasksCaption: "Illustrative product preview — not live operational data.",
    clarityTitle: "Clarity at every level.",
    clarityDescription: "See what's moving, what's overdue, and where your team needs support.",
    performanceAlt:
      "Illustrative Operix KPIs workspace showing Total Tasks, Task Completion Rate, Active Tasks, On-Time Completion and Overdue Tasks metrics, KPI Trend Over Time, Team Performance Comparison, KPI Status Split, Objective Progress, Target vs Actual and Variance, Leaderboard, Monthly Goal Attainment and Insights and Recommended Actions.",
    performanceCaption: "Illustrative product preview — not live operational data.",
  },
  features: {
    eyebrow: "Features",
    title: "Everything your operations run on.",
    accent: "Connected by design.",
    description:
      "Operix turns daily work into structured activity and data, so every role sees the same operational picture within its scope.",
    accessNote: "Access to each module follows your role, team, and organizational scope.",
    featuredTags: {
      tasks: "Core workflow",
      kpi: "Performance visibility",
      connect: "Connected context",
      openOps: "Operational intelligence",
    },
    supportingLabel: "Also inside the workspace",
    illustrativeNote: "Illustrative interface example",
    items: [
      {
        id: "tasks",
        title: "Task Management",
        description:
          "Create, assign, or self-claim work and move it through a clear submit-and-review workflow.",
      },
      {
        id: "teams",
        title: "Team Collaboration",
        description:
          "Organize admins, members, and teams around clear responsibilities and shared operational context.",
      },
      {
        id: "kpi",
        title: "KPI & Performance",
        description:
          "Track workload, completion, and on-time performance from structured task activity.",
      },
      {
        id: "reports",
        title: "Reports & Visibility",
        description:
          "Generate operational reports and manage upward reporting from one reviewable place.",
      },
      {
        id: "inventory",
        title: "Inventory Management",
        description:
          "Keep items, categories, assignments, and transactions recorded in a centralized register.",
      },
      {
        id: "documents",
        title: "Documents",
        description:
          "Store operational documents in a central repository that stays connected to the work.",
      },
      {
        id: "connect",
        title: "Operix Connect",
        description:
          "Keep conversations and decisions in context through direct messages and team channels.",
      },
      {
        id: "openOps",
        title: "Open Ops AI",
        description:
          "Ask read-only questions about the tasks and operational summaries your role is authorized to see.",
      },
    ],
  },
  howItWorks: {
    eyebrow: "How It Works",
    titleLead: "From task",
    titleAccent: "to outcome.",
    description:
      "Every task follows one clear path — from creation and ownership to submission and review.",
    stagePrefix: "Stage",
    progressLabel: "Workflow stages",
    previewMarker: "Illustrative product preview",
    previewCaption: "Illustrative product preview — not live operational data.",
    steps: [
      {
        id: "create",
        title: "Create",
        description:
          "Define the task, set scope, priority and due date, and add the instructions your team needs.",
        previewName: "workflow-create",
        previewAlt:
          "Illustrative Operix Create New Task page showing task details, assignment and ownership options, and task scope settings.",
      },
      {
        id: "assign",
        title: "Assign or claim",
        description:
          "Choose an eligible member with workload context, or open the task so a member can claim it.",
        previewName: "workflow-assign",
        previewAlt:
          "Illustrative Operix Assign Task dialog showing the selected task, eligible members with current workload, an optional assignment note and the Assign Task action.",
      },
      {
        id: "submit",
        title: "Submit work",
        description: "Share progress, deliverables and supporting files as a versioned submission.",
        previewName: "workflow-submit",
        previewAlt:
          "Illustrative Operix Submit Work dialog over an in-progress task, showing submission text, supporting files and the Submit Work action.",
      },
      {
        id: "review",
        title: "Review & complete",
        description:
          "The reviewer approves to complete the task or requests a revision with feedback.",
        previewName: "workflow-review",
        previewAlt:
          "Illustrative Operix Review Submission dialog over a submitted task, showing the advisory review panel, Approve and Request Revision decisions, feedback and the Save Review action.",
      },
    ],
  },
  openOps: {
    eyebrow: "Open Ops",
    titleLead: "Less searching.",
    titleMore: "More",
    titleAccent: "understanding.",
    description: "Ask questions, understand your work, and turn insights into next steps.",
    signInNote: "Available inside the Operix workspace after sign in.",
    link: "Explore Open Ops",
    previewAlt:
      "Illustrative Open Ops workspace showing conversation history, New Chat, a question about what needs attention today, and a structured read-only answer with highlights and matching tasks.",
    previewCaption: "Illustrative product preview — not live operational data.",
    assistantBadge: "Read-only assistant",
    assistantBasis: "Workspace summary",
    connectName: "Operix Connect",
    connectDescription:
      "Communicate, collaborate, and keep your work in sync through direct messages and team channels.",
    connectBadge: "Available in Operix",
    connectChannels: ["Direct messages", "Team channels"],
    connectPreviewAlt:
      "Illustrative Operix Connect workspace showing the channel sidebar and the operations channel conversation with messages and reactions.",
    connectIllustrationNote: "Illustrative Connect interface — not live conversations.",
  },
  finalCta: {
    title: "Make progress",
    accent: "visible.",
    description:
      "Request portal access to get started. New accounts are created after administrator approval.",
    primaryCta: "Request Portal Access",
  },
  footer: {
    navLabel: "Footer navigation",
    product: "Product",
    features: "Features",
    howItWorks: "How It Works",
    copyright: "© 2026 Operix • Pharmaceutical Workload & Operations Management Platform.",
  },
} as const;

export type HomeFeatureId = (typeof HOME_STRINGS.features.items)[number]["id"];
export type HomeWorkflowStep = (typeof HOME_STRINGS.howItWorks.steps)[number];
