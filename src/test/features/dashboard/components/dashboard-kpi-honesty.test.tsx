import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  makeAdminOverview,
  makeEmptyAdminOverview,
  makeEmptyMemberOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";
import {
  SuperAdminOperationalDetails,
  AdminOperationalDetails,
  MemberOperationalDetails,
} from "@/test/support/render/operational-details";

/**
 * KPI truthfulness contract (UI-D04-A).
 *
 * A field the backend never sends, or a rate with no valid denominator, must not
 * be presented as a measured zero. Genuine zeros must stay zero.
 */

const EXPECTED_UNAVAILABLE = "Not available in this overview";

describe("Super Admin KPI honesty", () => {
  it("never renders the four unbacked metrics as numbers", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    // Not present in the Super Admin overview payload.
    expect(screen.queryByText("4 Teams")).not.toBeInTheDocument();
    expect(screen.getByText("— Teams")).toBeInTheDocument();
    expect(screen.queryByText("11")).not.toBeInTheDocument();
    expect(screen.queryByText("0 min")).not.toBeInTheDocument();

    // Due Soon, On Time Rate and Average Completion are the three dashes.
    expect(screen.getAllByText("—")).toHaveLength(3);
  });

  it("keeps genuine zeros as zeros", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview({ overdueTasks: 0 })} />);

    // The card row must read 0, not an em dash.
    const overdueLabel = screen.getByText(DASHBOARD_STRINGS.metrics.overdueTasks);
    const row = overdueLabel.closest("div")?.parentElement;
    expect(row?.textContent).toContain("0");
    expect(row?.textContent).not.toContain("—");
  });

  it("explains the placeholder accessibly and in the badge title", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    // Three metric rows plus the team badge carry the explanation.
    expect(screen.getAllByText(/Not available in this overview/).length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByTitle(EXPECTED_UNAVAILABLE).length).toBeGreaterThanOrEqual(4);
  });

  it("labels the combined Admin + Member headline as People", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    expect(screen.getByText("33 People")).toBeInTheDocument();
    expect(screen.queryByText("33 Members")).not.toBeInTheDocument();
    expect(screen.getByText(DASHBOARD_STRINGS.metrics.totalAdmins)).toBeInTheDocument();
    expect(screen.getByText(DASHBOARD_STRINGS.metrics.totalMembers)).toBeInTheDocument();
  });

  it("keeps four cards and does not repeat a supporting metric", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    expect(screen.getAllByRole("article")).toHaveLength(4);

    const labels = [
      DASHBOARD_STRINGS.metrics.totalTasks,
      DASHBOARD_STRINGS.metrics.completedTasks,
      DASHBOARD_STRINGS.metrics.overdueTasks,
      DASHBOARD_STRINGS.metrics.cancelledTasks,
      DASHBOARD_STRINGS.metrics.totalAdmins,
      DASHBOARD_STRINGS.metrics.totalMembers,
      DASHBOARD_STRINGS.metrics.revisionRequired,
      DASHBOARD_STRINGS.metrics.reportsNeedingRevision,
      DASHBOARD_STRINGS.metrics.reviewQueue,
      DASHBOARD_STRINGS.metrics.onTimeRate,
      DASHBOARD_STRINGS.metrics.dueSoon,
      DASHBOARD_STRINGS.metrics.averageCompletion,
    ];

    /*
     * UI-D05-VP5-A: the operational card band now sits inside a disclosure, and
     * the executive summary above it repeats "Total Tasks" as its headline. The
     * rule this test protects is that no *supporting* metric is repeated inside
     * the operational cards, so the assertion is scoped to that band.
     */
    const operationalBand = document.querySelector("[data-kpi-band]") as HTMLElement;

    for (const label of labels) {
      expect(
        within(operationalBand).getAllByText(label),
        `${label} should appear once`,
      ).toHaveLength(1);
    }
  });
});

describe("Admin KPI honesty", () => {
  it("marks on-time rate and average completion unavailable in every case", () => {
    render(<AdminOperationalDetails overview={makeEmptyAdminOverview()} />);

    const [, , completionCard] = screen.getAllByRole("article");

    expect(within(completionCard).getAllByText("—")).toHaveLength(2);
    // The only measured 0% in this card is the completion rate itself.
    expect(within(completionCard).getAllByText("0%")).toHaveLength(1);
    expect(within(completionCard).queryByText("0 min")).not.toBeInTheDocument();
  });

  it("keeps supported Admin scope and counters real", () => {
    render(<AdminOperationalDetails overview={makeAdminOverview()} />);

    expect(screen.getByText("2 Teams")).toBeInTheDocument();
    expect(screen.getByText("8 Members")).toBeInTheDocument();
    expect(screen.getByText("Total: 40")).toBeInTheDocument();
    expect(screen.getByText("72.5%")).toBeInTheDocument();
  });

  it("keeps four cards and does not repeat a supporting metric", () => {
    render(<AdminOperationalDetails overview={makeAdminOverview()} />);

    expect(screen.getAllByRole("article")).toHaveLength(4);

    const labels = [
      DASHBOARD_STRINGS.metrics.completedTasks,
      DASHBOARD_STRINGS.metrics.overdueTasks,
      DASHBOARD_STRINGS.metrics.reviewQueue,
      DASHBOARD_STRINGS.metrics.dueSoon,
      DASHBOARD_STRINGS.metrics.revisionRequired,
      DASHBOARD_STRINGS.metrics.onTimeRate,
      DASHBOARD_STRINGS.metrics.averageCompletion,
      DASHBOARD_STRINGS.metrics.draftReports,
      DASHBOARD_STRINGS.metrics.reportsNeedingRevision,
    ];

    for (const label of labels) {
      expect(screen.getAllByText(label), `${label} should appear once`).toHaveLength(1);
    }
  });
});

describe("Member KPI accuracy", () => {
  it("renders the supported Member values exactly as reported", () => {
    render(<MemberOperationalDetails overview={makeMemberOverview()} />);

    expect(screen.getByText("66.67%")).toBeInTheDocument();
    expect(screen.getByText("Total: 12")).toBeInTheDocument();
    expect(screen.getByText("87.5%")).toBeInTheDocument();
    expect(screen.getByText("1h 35m")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(4);
    // No unsupported Member metric is invented.
    expect(screen.queryByText("—")).not.toBeInTheDocument();
  });

  it("distinguishes a genuine Member zero from an unavailable metric", () => {
    render(<MemberOperationalDetails overview={makeEmptyMemberOverview()} />);

    // A measured zero stays a zero; nothing is replaced by a dash.
    expect(screen.getAllByText("0%").length).toBeGreaterThan(0);
    expect(screen.getByText("0 min")).toBeInTheDocument();
    expect(screen.queryByText("—")).not.toBeInTheDocument();
  });
});

/**
 * UI-D04-B1: nullable KPI data integrity.
 *
 * The backend sends `null` when a supported rate/duration has no eligible
 * denominator. That is "not computable", not a measured zero, and the Dashboard
 * must say so at both the card headline and the metric row.
 */
describe("Nullable KPI integrity", () => {
  const completionCard = () => screen.getAllByRole("article")[2];

  it("shows a not-computable SUPER_ADMIN completion rate as unavailable, not 0%", () => {
    render(
      <SuperAdminOperationalDetails overview={makeSuperAdminOverview({ completionRate: null })} />,
    );

    const card = completionCard();

    expect(within(card).getByText(DASHBOARD_STRINGS.cards.completionRate)).toBeInTheDocument();
    expect(within(card).queryByText("0%")).not.toBeInTheDocument();
    // Headline plus the three unsupported rows.
    expect(within(card).getAllByText("—")).toHaveLength(4);
    expect(within(card).getAllByTitle(EXPECTED_UNAVAILABLE).length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByRole("article")).toHaveLength(4);
  });

  it("keeps a measured SUPER_ADMIN zero completion rate at 0%", () => {
    render(
      <SuperAdminOperationalDetails overview={makeSuperAdminOverview({ completionRate: 0 })} />,
    );

    const card = completionCard();

    expect(within(card).getByText("0%")).toBeInTheDocument();
    // The three genuinely unsupported rows remain unavailable.
    expect(within(card).getAllByText("—")).toHaveLength(3);
  });

  it("keeps a positive SUPER_ADMIN completion rate unchanged", () => {
    render(
      <SuperAdminOperationalDetails overview={makeSuperAdminOverview({ completionRate: 47.25 })} />,
    );

    expect(within(completionCard()).getByText("47.25%")).toBeInTheDocument();
  });

  it("shows a not-computable ADMIN scoped completion rate as unavailable", () => {
    render(<AdminOperationalDetails overview={makeAdminOverview({ completionRate: null })} />);

    const card = completionCard();

    expect(within(card).queryByText("0%")).not.toBeInTheDocument();
    // Headline plus on-time rate and average completion.
    expect(within(card).getAllByText("—")).toHaveLength(3);
    expect(screen.getAllByRole("article")).toHaveLength(4);
  });

  it("keeps a measured ADMIN zero completion rate at 0%", () => {
    render(<AdminOperationalDetails overview={makeAdminOverview({ completionRate: 0 })} />);

    const card = completionCard();

    expect(within(card).getByText("0%")).toBeInTheDocument();
    expect(within(card).getAllByText("—")).toHaveLength(2);
  });

  it("shows every not-computable MEMBER metric as unavailable", () => {
    render(
      <MemberOperationalDetails
        overview={makeMemberOverview({
          completionRate: null,
          onTimeRate: null,
          averageCompletionMinutes: null,
        })}
      />,
    );

    const card = completionCard();

    expect(within(card).queryByText("0%")).not.toBeInTheDocument();
    expect(within(card).queryByText("0 min")).not.toBeInTheDocument();
    // Headline completion rate, on-time rate and average completion.
    expect(within(card).getAllByText("—")).toHaveLength(3);
    expect(screen.getAllByRole("article")).toHaveLength(4);
  });

  it("keeps measured MEMBER zeroes at 0% and 0 min", () => {
    render(
      <MemberOperationalDetails
        overview={makeMemberOverview({
          completionRate: 0,
          onTimeRate: 0,
          averageCompletionMinutes: 0,
        })}
      />,
    );

    const card = completionCard();

    expect(within(card).getAllByText("0%")).toHaveLength(2); // headline + on-time rate
    expect(within(card).getByText("0 min")).toBeInTheDocument();
    expect(within(card).queryByText("—")).not.toBeInTheDocument();
  });

  it("never renders NaN or a fabricated percentage for invalid data", () => {
    render(
      <MemberOperationalDetails
        overview={makeMemberOverview({
          completionRate: Number.NaN as unknown as number,
          onTimeRate: null,
          averageCompletionMinutes: null,
        })}
      />,
    );

    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Infinity/)).not.toBeInTheDocument();
    expect(within(completionCard()).getAllByText("—")).toHaveLength(3);
  });

  it("keeps the four-card composition intact for every role", () => {
    for (const view of [
      <SuperAdminOperationalDetails
        key="sa"
        overview={makeSuperAdminOverview({ completionRate: null })}
      />,
      <AdminOperationalDetails key="ad" overview={makeAdminOverview({ completionRate: null })} />,
      <MemberOperationalDetails
        key="me"
        overview={makeMemberOverview({
          completionRate: null,
          onTimeRate: null,
          averageCompletionMinutes: null,
        })}
      />,
    ]) {
      const { unmount } = render(view);
      expect(screen.getAllByRole("article")).toHaveLength(4);
      unmount();
    }
  });
});
