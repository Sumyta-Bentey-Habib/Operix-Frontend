import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  makeAdminOverview,
  makeEmptyMemberOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";

/**
 * MEMBER Dashboard KPI composition (UI-D04-B2).
 *
 * Fixture-based: these assertions run against the typed in-memory Member
 * overview fixtures, not against a live authenticated Member session.
 *
 * The four cards keep their titles and backed headlines. Every backed metric is
 * rendered exactly once, so no number is repeated to pad a card.
 */

const MEMBER_CARD_TITLES = [
  DASHBOARD_STRINGS.cards.myActiveTasks,
  DASHBOARD_STRINGS.cards.taskQuality,
  DASHBOARD_STRINGS.cards.myPerformance,
  DASHBOARD_STRINGS.cards.unreadAlerts,
];

/** Labels that must never appear as a MEMBER supporting row any more. */
const REMOVED_ROW_LABELS = [
  DASHBOARD_STRINGS.metrics.totalTasks,
  DASHBOARD_STRINGS.metrics.activeTasks,
  DASHBOARD_STRINGS.metrics.revisionRequired,
];

/** Labels that must appear exactly once across the whole band. */
const UNIQUE_ROW_LABELS = [
  DASHBOARD_STRINGS.metrics.dueSoon,
  DASHBOARD_STRINGS.metrics.overdueTasks,
  DASHBOARD_STRINGS.metrics.completedTasks,
  DASHBOARD_STRINGS.metrics.onTimeRate,
  DASHBOARD_STRINGS.metrics.averageCompletion,
];

const cards = () => screen.getAllByRole("article");

describe("Member KPI composition", () => {
  it("keeps exactly four cards with their existing titles and order", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    expect(cards()).toHaveLength(4);
    MEMBER_CARD_TITLES.forEach((title, index) => {
      expect(within(cards()[index]).getByText(title)).toBeInTheDocument();
    });
  });

  it("preserves every backed headline value", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    // My Active Tasks -> active count, with the total kept in the badge.
    expect(within(cards()[0]).getByText("4")).toBeInTheDocument();
    expect(within(cards()[0]).getByText("Total: 12")).toBeInTheDocument();

    // Task Quality -> revision count, singular and plural units.
    expect(within(cards()[1]).getByText("1 Revision")).toBeInTheDocument();

    // My Performance -> completion rate.
    expect(within(cards()[2]).getByText("66.67%")).toBeInTheDocument();

    // Unread Alerts -> unread notification count.
    expect(within(cards()[3]).getByText("3")).toBeInTheDocument();
  });

  it("renders each backed supporting metric exactly once", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    for (const label of UNIQUE_ROW_LABELS) {
      expect(screen.getAllByText(label), `${label} should appear once`).toHaveLength(1);
    }
  });

  it("no longer repeats Total Tasks, Active Tasks or Revision Required", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    for (const label of REMOVED_ROW_LABELS) {
      expect(screen.queryAllByText(label), `${label} should be gone`).toHaveLength(0);
    }
    // The revision count exists once, as the Task Quality headline.
    expect(screen.getAllByText(/Revision/)).toHaveLength(1);
  });

  it("keeps the backed values from the typed fixture", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    // My Active Tasks: 4 active, 12 total, 2 due soon.
    expect(within(cards()[0]).getByText("2")).toBeInTheDocument();

    // Task Quality: 1 revision required, 1 overdue.
    expect(within(cards()[1]).getByText("1")).toBeInTheDocument();

    // My Performance: 66.67% completion, 87.5% on time, 8 completed, 1h 35m average.
    expect(within(cards()[2]).getByText("87.5%")).toBeInTheDocument();
    expect(within(cards()[2]).getByText("8")).toBeInTheDocument();
    expect(within(cards()[2]).getByText("1h 35m")).toBeInTheDocument();
  });

  it("leaves Unread Alerts headline-only instead of padding it with task counts", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    const unreadCard = cards()[3];

    expect(within(unreadCard).getByText(DASHBOARD_STRINGS.cards.unreadAlerts)).toBeInTheDocument();
    for (const label of [...UNIQUE_ROW_LABELS, ...REMOVED_ROW_LABELS]) {
      expect(within(unreadCard).queryByText(label)).toBeNull();
    }
  });

  it("renders a fully empty Member state without inventing values", () => {
    render(<MemberDashboard overview={makeEmptyMemberOverview()} />);

    expect(cards()).toHaveLength(4);

    // My Active Tasks: 0 active, total 0, 0 due soon.
    expect(within(cards()[0]).getByText("Total: 0")).toBeInTheDocument();
    expect(within(cards()[0]).getAllByText("0").length).toBeGreaterThanOrEqual(2);

    // Task Quality: plural zero revisions, 0 overdue.
    expect(within(cards()[1]).getByText("0 Revisions")).toBeInTheDocument();
    expect(within(cards()[1]).getByText("0")).toBeInTheDocument();

    // My Performance: a measured 0% completion and 0% on time, 0 min average.
    expect(within(cards()[2]).getAllByText("0%")).toHaveLength(2);
    expect(within(cards()[2]).getByText("0 min")).toBeInTheDocument();
    expect(within(cards()[2]).queryByText("—")).not.toBeInTheDocument();

    // Unread Alerts: 0.
    expect(within(cards()[3]).getByText("0")).toBeInTheDocument();
  });

  it("keeps a not-computable performance metric unavailable rather than 0", () => {
    render(
      <MemberDashboard
        overview={makeMemberOverview({
          completionRate: null,
          onTimeRate: null,
          averageCompletionMinutes: null,
        })}
      />,
    );

    expect(within(cards()[2]).getAllByText("—")).toHaveLength(3);
    expect(within(cards()[2]).queryByText("0%")).not.toBeInTheDocument();
    expect(within(cards()[2]).queryByText("0 min")).not.toBeInTheDocument();
    // The unavailable headline is explained, not a silent glyph.
    expect(
      within(cards()[2]).getAllByTitle(DASHBOARD_STRINGS.unavailable.explanation).length,
    ).toBeGreaterThanOrEqual(3);
  });

  it("never exposes another role's metrics", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    for (const forbidden of [
      DASHBOARD_STRINGS.metrics.totalAdmins,
      DASHBOARD_STRINGS.metrics.totalMembers,
      DASHBOARD_STRINGS.metrics.scopedTeams,
      DASHBOARD_STRINGS.cards.managementReports,
      DASHBOARD_STRINGS.cards.operationalScope,
      DASHBOARD_STRINGS.cards.managedScope,
      DASHBOARD_STRINGS.cards.mySubmittedReports,
    ]) {
      expect(screen.queryByText(forbidden)).not.toBeInTheDocument();
    }
  });
});

describe("Member change did not touch the other roles", () => {
  it("keeps the Super Admin composition unchanged", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    expect(cards()).toHaveLength(4);
    expect(screen.getByText("33 People")).toBeInTheDocument();
    expect(screen.getByText("— Teams")).toBeInTheDocument();
    // Super Admin still owns its Total Tasks row. The executive summary above the
    // disclosure also prints "Total Tasks", so this scopes to the operational band.
    expect(
      within(document.querySelector("[data-kpi-band]") as HTMLElement).getAllByText(
        DASHBOARD_STRINGS.metrics.totalTasks,
      ),
    ).toHaveLength(1);
    expect(screen.getAllByText(DASHBOARD_STRINGS.metrics.dueSoon)).toHaveLength(1);
  });

  it("keeps the Admin composition unchanged", () => {
    render(<AdminDashboard overview={makeAdminOverview()} />);

    expect(cards()).toHaveLength(4);
    expect(screen.getByText("Total: 40")).toBeInTheDocument();
    expect(screen.getByText("2 Teams")).toBeInTheDocument();
    expect(screen.getByText("8 Members")).toBeInTheDocument();
    expect(screen.getAllByText(DASHBOARD_STRINGS.metrics.dueSoon)).toHaveLength(1);
    expect(screen.getAllByText(DASHBOARD_STRINGS.metrics.completedTasks)).toHaveLength(1);
  });
});
