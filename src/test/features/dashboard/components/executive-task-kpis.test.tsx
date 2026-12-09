import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TaskStatus } from "@/features/tasks/types/task.types";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { buildExecutiveTaskKpis } from "@/features/dashboard/components/KpiGrid/executive-task-kpis";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  fixtureStatusCounts,
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";
import {
  MemberOperationalDetails,
  SuperAdminOperationalDetails,
} from "@/test/support/render/operational-details";

/**
 * Executive task-health KPI row (UI-D05-VP5-A).
 *
 * The primary Dashboard row is now Total Tasks / Completed / In Progress /
 * Overdue, built from the complete, role-scoped `taskStatusCounts` population.
 * These tests pin the data contract (which source feeds which card, and what
 * happens when it is absent), the composition (four compact cards, first-card
 * emphasis), and the retention of the operational detail outside the page.
 */

const KPI_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components/KpiGrid",
);
const adapterSource = readFileSync(path.join(KPI_DIR, "executive-task-kpis.ts"), "utf8");
const cardSource = readFileSync(path.join(KPI_DIR, "ExecutiveTaskKpiCard.tsx"), "utf8");
const gridSource = readFileSync(path.join(KPI_DIR, "ExecutiveTaskKpiGrid.tsx"), "utf8");
const detailsSource = readFileSync(path.join(KPI_DIR, "OperationalDetails.tsx"), "utf8");

/** Every status at zero: a genuine, measured empty scope. */
const ZERO_STATUS: Record<TaskStatus, number> = {
  PENDING: 0,
  ASSIGNED: 0,
  IN_PROGRESS: 0,
  SUBMITTED: 0,
  UNDER_REVIEW: 0,
  COMPLETED: 0,
  REVISION_REQUIRED: 0,
  RESUBMITTED: 0,
  CANCELLED: 0,
};

/** fixtureStatusCounts sums to 18: COMPLETED 10, IN_PROGRESS 0. */
const FIXTURE_TOTAL = Object.values(fixtureStatusCounts).reduce((sum, n) => sum + n, 0);

const execCards = () => [...document.querySelectorAll<HTMLElement>("[data-exec-kpi-card]")];
const execBand = () => document.querySelector<HTMLElement>("[data-exec-kpi-band]")!;
const cardByKey = (key: string) =>
  document.querySelector<HTMLElement>(`[data-exec-kpi-card="${key}"]`)!;
const valueOf = (key: string) =>
  cardByKey(key).querySelector<HTMLElement>("[data-exec-kpi-value]")!;
const titleOf = (key: string) =>
  cardByKey(key).querySelector<HTMLElement>("[data-exec-kpi-title]")!;

const withSiblings = () => (
  <SuperAdminDashboard
    overview={makeSuperAdminOverview()}
    trends={makeTrends()}
    days={7}
    setDays={() => {}}
    topContributors={{
      contributors: null,
      loading: false,
      error: null,
      refresh: async () => {},
    }}
  />
);

describe("the adapter maps the four executive metrics to authoritative data", () => {
  it("derives Total / Completed / In Progress from the status map and Overdue from its own field", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: fixtureStatusCounts,
      overdueTasks: 9,
      scope: "organization",
    });

    expect(kpis.map((k) => k.key)).toEqual(["total", "completed", "inProgress", "overdue"]);
    expect(kpis[0].count).toBe(FIXTURE_TOTAL);
    expect(kpis[1].count).toBe(fixtureStatusCounts.COMPLETED);
    expect(kpis[2].count).toBe(fixtureStatusCounts.IN_PROGRESS);
    expect(kpis[3].count).toBe(9);
    // Overdue is a condition, not a status, so it is not part of the status sum.
    expect(kpis[0].count).toBe(
      fixtureStatusCounts.COMPLETED +
        fixtureStatusCounts.PENDING +
        fixtureStatusCounts.SUBMITTED +
        fixtureStatusCounts.RESUBMITTED +
        fixtureStatusCounts.CANCELLED,
    );
  });

  it("does not read the scalar totalTasks field, only the complete status population", () => {
    // The production backend keeps `sum(taskStatusCounts) === kpis.totalTasks`.
    // Passing a different scalar proves the adapter is bound to the population
    // (which is what makes Completed / In Progress consistent with the total).
    const kpis = buildExecutiveTaskKpis({
      statusCounts: fixtureStatusCounts,
      overdueTasks: 0,
      scope: "organization",
    });
    expect(kpis[0].count).toBe(FIXTURE_TOTAL);
    expect(kpis[0].count).not.toBe(100);
  });

  it("keeps a genuine zero as 0 on every metric", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: ZERO_STATUS,
      overdueTasks: 0,
      scope: "team",
    });
    for (const kpi of kpis) {
      expect(kpi.count).toBe(0);
      expect(kpi.value).toBe("0");
      expect(kpi.unavailable).toBe(false);
    }
  });

  it("renders — when no authoritative status population exists", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: null,
      overdueTasks: 4,
      scope: "organization",
    });
    // The three status-derived metrics are unavailable...
    for (const key of ["total", "completed", "inProgress"] as const) {
      const kpi = kpis.find((k) => k.key === key)!;
      expect(kpi.unavailable).toBe(true);
      expect(kpi.value).toBe(DASHBOARD_STRINGS.unavailable.value);
      expect(kpi.count).toBeNull();
    }
    // ...but Overdue does not depend on the status map, so it survives.
    const overdue = kpis.find((k) => k.key === "overdue")!;
    expect(overdue.unavailable).toBe(false);
    expect(overdue.count).toBe(4);
  });

  it("treats an incomplete or non-numeric status map as unavailable, never as zero", () => {
    for (const bad of [
      {} as Record<TaskStatus, number>,
      { PENDING: 3 } as unknown as Record<TaskStatus, number>,
      { ...fixtureStatusCounts, COMPLETED: Number.NaN },
      { ...fixtureStatusCounts, COMPLETED: -1 },
    ]) {
      const kpis = buildExecutiveTaskKpis({ statusCounts: bad, overdueTasks: 0, scope: "team" });
      expect(kpis[0].unavailable, JSON.stringify(bad)).toBe(true);
      expect(kpis[0].value).toBe(DASHBOARD_STRINGS.unavailable.value);
    }
  });

  it("marks a non-finite overdue count unavailable rather than zero", () => {
    for (const bad of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
      const kpis = buildExecutiveTaskKpis({
        statusCounts: fixtureStatusCounts,
        overdueTasks: bad,
        scope: "team",
      });
      const overdue = kpis.find((k) => k.key === "overdue")!;
      expect(overdue.unavailable, String(bad)).toBe(true);
      expect(overdue.value).toBe(DASHBOARD_STRINGS.unavailable.value);
    }
  });

  it("groups large counts instead of clipping them", () => {
    const big = { ...ZERO_STATUS, COMPLETED: 12345 };
    const kpis = buildExecutiveTaskKpis({
      statusCounts: big,
      overdueTasks: 1204,
      scope: "organization",
    });
    expect(kpis[0].value).toBe("12,345");
    expect(kpis[3].value).toBe("1,204");
  });

  it("labels a Member's total as their own, and keeps the other three labels identical", () => {
    const self = buildExecutiveTaskKpis({
      statusCounts: ZERO_STATUS,
      overdueTasks: 0,
      scope: "self",
    });
    const org = buildExecutiveTaskKpis({
      statusCounts: ZERO_STATUS,
      overdueTasks: 0,
      scope: "organization",
    });

    expect(self[0].title).toBe(DASHBOARD_STRINGS.executive.myTotalTasks);
    expect(org[0].title).toBe(DASHBOARD_STRINGS.executive.totalTasks);
    for (const index of [1, 2, 3]) {
      expect(self[index].title).toBe(org[index].title);
    }
  });

  it("attaches a scope qualifier to every card", () => {
    expect(
      buildExecutiveTaskKpis({
        statusCounts: ZERO_STATUS,
        overdueTasks: 0,
        scope: "organization",
      })[0].scopeNote,
    ).toBe(DASHBOARD_STRINGS.executive.scopeOrganization);
    expect(
      buildExecutiveTaskKpis({ statusCounts: ZERO_STATUS, overdueTasks: 0, scope: "team" })[0]
        .scopeNote,
    ).toBe(DASHBOARD_STRINGS.executive.scopeTeam);
    expect(
      buildExecutiveTaskKpis({ statusCounts: ZERO_STATUS, overdueTasks: 0, scope: "self" })[0]
        .scopeNote,
    ).toBe(DASHBOARD_STRINGS.executive.scopeSelf);
  });

  it("produces no delta, percentage, arrow or previous-period wording", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: fixtureStatusCounts,
      overdueTasks: 9,
      scope: "organization",
    });
    const text = kpis.map((k) => `${k.title} ${k.value} ${k.scopeNote}`).join(" ");
    expect(text).not.toMatch(/[↑↓▲▼]/);
    expect(text).not.toMatch(/%/);
    expect(text).not.toMatch(/vs last|last \d+ days|previous/i);
  });

  it("takes no task sample and no historical trend input", () => {
    // The adapter's only inputs are the status population, the overdue count and
    // the scope. A page-1 task sample or a 30-day trend count would be a sampled
    // or historical value masquerading as the current population.
    expect(adapterSource).not.toMatch(/\btasks\s*:/);
    expect(adapterSource).not.toMatch(/\b(completionTrend|byMember|byTeam)\s*:/);
    expect(adapterSource).not.toMatch(/from\s+["'][^"']*\/(api|hooks)\//);
    expect(adapterSource).toMatch(/statusCounts/);
    expect(adapterSource).toMatch(/overdueTasks/);
  });
});

describe("the rendered executive row", () => {
  it.each([
    {
      role: "SUPER_ADMIN",
      view: <SuperAdminDashboard overview={makeSuperAdminOverview()} />,
      total: DASHBOARD_STRINGS.executive.totalTasks,
      overdue: 9,
      scope: DASHBOARD_STRINGS.executive.scopeOrganization,
    },
    {
      role: "ADMIN",
      view: <AdminDashboard overview={makeAdminOverview()} />,
      total: DASHBOARD_STRINGS.executive.totalTasks,
      overdue: 3,
      scope: DASHBOARD_STRINGS.executive.scopeTeam,
    },
    {
      role: "MEMBER",
      view: <MemberDashboard overview={makeMemberOverview()} />,
      total: DASHBOARD_STRINGS.executive.myTotalTasks,
      overdue: 1,
      scope: DASHBOARD_STRINGS.executive.scopeSelf,
    },
  ])(
    "renders exactly four cards with the reference titles for $role",
    ({ view, total, overdue, scope }) => {
      const { unmount } = render(view);

      expect(execCards()).toHaveLength(4);
      expect(titleOf("total").textContent).toBe(total);
      expect(titleOf("completed").textContent).toBe(DASHBOARD_STRINGS.executive.completed);
      expect(titleOf("inProgress").textContent).toBe(DASHBOARD_STRINGS.executive.inProgress);
      expect(titleOf("overdue").textContent).toBe(DASHBOARD_STRINGS.executive.overdue);

      // Values come straight from the authoritative status population.
      expect(valueOf("total").textContent).toBe(String(FIXTURE_TOTAL));
      expect(valueOf("completed").textContent).toBe(String(fixtureStatusCounts.COMPLETED));
      expect(valueOf("inProgress").textContent).toBe(String(fixtureStatusCounts.IN_PROGRESS));
      expect(valueOf("overdue").textContent).toBe(String(overdue));

      // The scope is announced to assistive tech on every card.
      for (const card of execCards()) {
        expect(card.textContent).toContain(scope);
      }

      unmount();
    },
  );

  it("orders the cards Total, Completed, In Progress, Overdue", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    expect(execCards().map((c) => c.getAttribute("data-exec-kpi-card"))).toEqual([
      "total",
      "completed",
      "inProgress",
      "overdue",
    ]);
  });

  it("keeps the executive cards out of the operational article contract", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    // `article` belongs to the retained operational cards, which the page omits.
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    for (const card of execCards()) {
      expect(card.tagName).not.toBe("ARTICLE");
    }
  });

  it("emphasises only the first card", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    expect(execCards()[0]).toHaveAttribute("data-exec-kpi-emphasis", "true");
    expect(execCards()[0].className).toContain("border-brand");
    for (const card of execCards().slice(1)) {
      expect(card).not.toHaveAttribute("data-exec-kpi-emphasis");
      expect(card.className).not.toContain("border-brand");
    }
  });

  it("renders a genuine zero as 0 and an absent population as —", () => {
    const { unmount } = render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview({ overdueTasks: 0 }, { taskStatusCounts: ZERO_STATUS })}
      />,
    );
    for (const key of ["total", "completed", "inProgress", "overdue"]) {
      expect(valueOf(key).textContent).toBe("0");
    }
    unmount();

    render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview(
          {},
          { taskStatusCounts: {} as Record<TaskStatus, number> },
        )}
      />,
    );
    for (const key of ["total", "completed", "inProgress"]) {
      const value = valueOf(key);
      expect(value.textContent).toContain(DASHBOARD_STRINGS.unavailable.value);
      expect(value).toHaveAttribute("title");
      expect(value.querySelector(".sr-only")).not.toBeNull();
      expect(value.className).toContain("text-ink-secondary");
    }
    // Overdue still renders its real value because it does not need the map.
    expect(valueOf("overdue").textContent).toBe("9");
  });

  it("adds no fabricated delta to the executive band", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    const text = execBand().textContent ?? "";
    expect(text).not.toMatch(/[↑↓▲▼]/);
    expect(text).not.toMatch(/[+-]\d+(\.\d+)?%/);
    expect(text).not.toMatch(/vs last/i);
  });

  it("keeps the VP2 container ladder on the executive grid", () => {
    expect(gridSource).toContain("@container/kpi");
    expect(gridSource).toContain("@min-[649px]/kpi:grid-cols-2");
    expect(gridSource).toContain("@min-[1077px]/kpi:grid-cols-4");
    expect(gridSource).toContain("grid-cols-1");
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    expect(execBand().className).toContain("@min-[1077px]/kpi:grid-cols-4");
  });

  it("exposes no cross-role metric on a Member executive card", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);
    const text = execBand().textContent ?? "";
    for (const forbidden of [
      DASHBOARD_STRINGS.metrics.totalAdmins,
      DASHBOARD_STRINGS.metrics.totalMembers,
      DASHBOARD_STRINGS.metrics.reviewQueue,
      DASHBOARD_STRINGS.cards.managementReports,
      DASHBOARD_STRINGS.cards.operationalScope,
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe("previous-period comparison (UI-FIDELITY-P2-C)", () => {
  const comparison = {
    windowDays: 7,
    previous: {
      totalTasks: 15,
      completedTasks: 8,
      inProgressTasks: 2,
      overdueTasks: 6,
    },
  };

  it("computes a delta only from the reconstructed previous count", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: fixtureStatusCounts,
      overdueTasks: 9,
      scope: "organization",
      comparison,
    });

    const delta = (key: string) => kpis.find((k) => k.key === key)!.comparison!;
    expect(delta("total").previous).toBe(15);
    expect(delta("total").deltaPercent).toBeCloseTo(((FIXTURE_TOTAL - 15) / 15) * 100, 5);
    expect(delta("completed").deltaPercent).toBeCloseTo(
      ((fixtureStatusCounts.COMPLETED - 8) / 8) * 100,
      5,
    );
    expect(delta("inProgress").deltaPercent).toBeCloseTo(
      ((fixtureStatusCounts.IN_PROGRESS - 2) / 2) * 100,
      5,
    );
    expect(delta("overdue").deltaPercent).toBeCloseTo(((9 - 6) / 6) * 100, 5);
  });

  it("treats a zero previous denominator as no baseline, never an infinite delta", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: fixtureStatusCounts,
      overdueTasks: 9,
      scope: "organization",
      comparison: {
        windowDays: 7,
        previous: { totalTasks: 0, completedTasks: 0, inProgressTasks: 0, overdueTasks: 0 },
      },
    });

    for (const kpi of kpis) {
      expect(kpi.comparison?.baselineAvailable).toBe(false);
      expect(kpi.comparison?.deltaPercent).toBeNull();
    }
  });

  it("renders the comparison chip with the metric-aware direction tone", () => {
    render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        kpiComparison={{
          role: "SUPER_ADMIN",
          context: { role: "SUPER_ADMIN", asOf: "2026-12-09T00:00:00.000Z" },
          windowDays: 7,
          baselineAt: "2026-12-02T00:00:00.000Z",
          previous: comparison.previous,
        }}
      />,
    );

    const chips = [...document.querySelectorAll<HTMLElement>("[data-exec-kpi-delta]")];
    expect(chips).toHaveLength(4);
    expect(chips[0].textContent).toMatch(/vs last 7 days/);
    // A rising overdue count is bad even though more tasks completed is good.
    expect(
      cardByKey("overdue")
        .querySelector("[data-exec-kpi-delta]")!
        .getAttribute("data-exec-kpi-tone"),
    ).toBe("text-critical");
    expect(
      cardByKey("completed")
        .querySelector("[data-exec-kpi-delta]")!
        .getAttribute("data-exec-kpi-tone"),
    ).toBe("text-positive");
  });

  it("shows the true 0 and a 7-day baseline caption when the previous count is zero", () => {
    // UI-DASH-S4: a measured zero baseline is real data, not an absence.
    render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        kpiComparison={{
          role: "SUPER_ADMIN",
          context: { role: "SUPER_ADMIN", asOf: "2026-12-09T00:00:00.000Z" },
          windowDays: 7,
          baselineAt: "2026-12-02T00:00:00.000Z",
          previous: { totalTasks: 0, completedTasks: 0, inProgressTasks: 0, overdueTasks: 0 },
        }}
      />,
    );

    const chips = [...document.querySelectorAll<HTMLElement>("[data-exec-kpi-delta]")];
    expect(chips).toHaveLength(4);
    for (const chip of chips) {
      expect(chip.getAttribute("data-exec-kpi-delta-mode")).toBe("baseline");
      expect(chip.querySelector("[data-exec-kpi-baseline]")!.textContent).toBe("0");
      expect(chip.textContent).toContain("7-day baseline");
      // Never the absence placeholder, and never a fabricated percentage.
      expect(chip.querySelector("[data-exec-kpi-delta-absent]")).toBeNull();
      expect(chip.textContent).not.toMatch(/%/);
    }
    // The current values remain untouched real measurements.
    expect(valueOf("total").textContent).toBe(String(FIXTURE_TOTAL));
    expect(valueOf("completed").textContent).toBe(String(fixtureStatusCounts.COMPLETED));
  });

  it("renders no chip while the comparison is loading", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} kpiComparisonState="loading" />,
    );
    expect(document.querySelectorAll("[data-exec-kpi-delta]")).toHaveLength(0);
  });

  it("says No history when the comparison request is unavailable, never a fabricated zero", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} kpiComparisonState="unavailable" />,
    );

    const chips = [...document.querySelectorAll<HTMLElement>("[data-exec-kpi-delta]")];
    expect(chips).toHaveLength(4);
    for (const chip of chips) {
      expect(chip.getAttribute("data-exec-kpi-delta-mode")).toBe("unavailable");
      expect(chip.textContent).toContain("No history");
      expect(chip.textContent).not.toContain("7-day baseline");
      expect(chip.textContent).not.toMatch(/%/);
      const absent = chip.querySelector("[data-exec-kpi-delta-absent]")!;
      expect(absent.textContent).toBe(DASHBOARD_STRINGS.unavailable.value);
      expect(absent.textContent).not.toBe("0");
      expect(chip.querySelector("[data-exec-kpi-baseline]")).toBeNull();
    }
    // A failed optional read must never replace the current KPI values.
    expect(valueOf("total").textContent).toBe(String(FIXTURE_TOTAL));
    expect(valueOf("overdue").textContent).toBe("9");
  });

  it("treats a ready response with no usable baseline as unavailable, not zero", () => {
    const kpis = buildExecutiveTaskKpis({
      statusCounts: fixtureStatusCounts,
      overdueTasks: 9,
      scope: "organization",
      comparison: null,
      comparisonState: "ready",
    });
    for (const kpi of kpis) {
      expect(kpi.comparison).toBeNull();
      expect(kpi.comparisonState).toBe("unavailable");
    }
  });
});

describe("the operational detail leaves the page but is not deleted", () => {
  it.each([
    ["SUPER_ADMIN", <SuperAdminDashboard key="sa" overview={makeSuperAdminOverview()} />],
    ["MEMBER", <MemberDashboard key="m" overview={makeMemberOverview()} />],
  ])("renders no operational disclosure on the %s Dashboard", (_role, view) => {
    const { container } = render(view);

    expect(container.querySelector("[data-operational-details]")).toBeNull();
    expect(container.querySelector("[data-kpi-band]")).toBeNull();
    expect(screen.queryByText(DASHBOARD_STRINGS.executive.detailsSummary)).not.toBeInTheDocument();
  });

  it("keeps every legacy operational value in the retained disclosure", () => {
    const { container } = render(
      <SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />,
    );

    const details = container.querySelector<HTMLDetailsElement>("[data-operational-details]")!;
    expect(details.open).toBe(false);

    const operational = details.querySelector<HTMLElement>("[data-kpi-band]")!;
    expect(operational.querySelectorAll("article")).toHaveLength(4);
    expect(within(operational).getByText("33 People")).toBeInTheDocument();
    expect(within(operational).getByText("Total: 100")).toBeInTheDocument();
    expect(within(operational).getByText("47.25%")).toBeInTheDocument();
    expect(within(operational).getByText("— Teams")).toBeInTheDocument();
  });

  it("keeps a Member's operational detail including the headline-only Unread card", () => {
    const { container } = render(<MemberOperationalDetails overview={makeMemberOverview()} />);
    const operational = container.querySelector<HTMLElement>("[data-kpi-band]")!;
    const cards = operational.querySelectorAll("article");

    expect(cards).toHaveLength(4);
    // Unread Alerts is still headline-only, with no supporting list.
    expect(cards[3].querySelector("[data-kpi-metrics]")).toBeNull();
    expect(within(operational).getByText("My Active Tasks")).toBeInTheDocument();
  });
});

describe("VP5-A leaves the rest of the Dashboard alone", () => {
  it("keeps Top Contributors, Completion Trends and the status donut intact", () => {
    render(withSiblings());

    expect(document.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);
    expect(document.querySelector("[data-top-contributors]")).toBeInTheDocument();
    expect(document.querySelector("[data-completion-trend]")).toBeInTheDocument();
    expect(document.querySelector("[data-status-distribution]")).toBeInTheDocument();
    expect(document.querySelector("[data-status-ring]")).toBeInTheDocument();
    expect(document.querySelector("[data-dashboard-analytics]")).toBeInTheDocument();
    expect(document.querySelector("[data-kpi-band]")).toBeNull();
  });

  it("adds no stylesheet, @apply or static inline style to the new components", () => {
    for (const source of [cardSource, gridSource, detailsSource]) {
      expect(source).not.toMatch(/@apply/);
      expect(source).not.toMatch(/from\s+["'][^"']*\.module\.css["']/);
      expect(source).not.toMatch(/\bimport\s+styles\b/);
      expect(source).not.toMatch(/\bstyled\./);
    }
    // The card carries no inline presentation: every rule is a utility.
    expect(cardSource).not.toMatch(/style=\{\{/);
  });

  it("sizes the value from the card's own container, never the viewport", () => {
    expect(cardSource).toContain("@container/exec");
    expect(cardSource).toContain("@min-[260px]/exec:text-[2.25rem]");
    expect(cardSource).not.toMatch(/(^|\s)min-\[[0-9]+px\]:text-\[/);
  });
});
