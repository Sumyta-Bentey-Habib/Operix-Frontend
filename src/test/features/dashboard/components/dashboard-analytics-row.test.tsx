import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DashboardAnalyticsRow } from "@/features/dashboard/components/RoleDashboards/DashboardAnalyticsRow";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import type { DashboardTopContributorsState } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeMemberTopContributors,
  makeSuperAdminOverview,
  makeTopContributors,
  makeTrends,
} from "@/test/support/fixtures/dashboard";

/**
 * Three-panel analytical composition (UI-D05-C3-B3).
 *
 * The row is a container-query grid, not a viewport grid: the sidebar can be
 * expanded or collapsed, so only the row's own content width decides whether
 * three panels still fit. These cases pin the panel order, the container-query
 * contract and the fact that B3 changed no stylesheet.
 */

const COMPONENT_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components",
);

const contributorState = (contributors = makeTopContributors()): DashboardTopContributorsState => ({
  contributors,
  loading: false,
  error: null,
  refresh: vi.fn(),
});

describe("DashboardAnalyticsRow", () => {
  it("keeps the analytics marker on the grid and the query container on an ancestor", () => {
    const { container } = render(
      <DashboardAnalyticsRow>
        <div data-panel="a" />
        <div data-panel="b" />
      </DashboardAnalyticsRow>,
    );

    const row = container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    const queryContainer = container.querySelector(".\\@container\\/analytics") as HTMLElement;

    expect(row).toBeInTheDocument();
    expect(queryContainer).toBeInTheDocument();
    // A container query only applies to descendants, so the grid must not be the
    // container it queries.
    expect(queryContainer).not.toBe(row);
    expect(queryContainer.contains(row)).toBe(true);
    expect(row.children).toHaveLength(2);
  });

  it("declares the documented container breakpoints in source", () => {
    const source = readFileSync(
      path.join(COMPONENT_DIR, "RoleDashboards/DashboardAnalyticsRow.tsx"),
      "utf8",
    );

    expect(source).toContain("@container/analytics");
    expect(source).toContain("@min-[900px]/analytics:grid-cols-2");
    expect(source).toContain(
      "@min-[1320px]/analytics:grid-cols-[minmax(0,340fr)_minmax(0,592fr)_minmax(0,388fr)]",
    );
    /*
     * UI-D05-VP5-B replaced `items-start` with the default stretch alignment: the
     * panels in one row must share the row height instead of each stopping at its
     * own content height. The alignment itself is asserted against the rendered
     * grid in analytics-row-balance.test.tsx.
     */
    expect(source).toContain("@min-[900px]/analytics:[&>*:nth-child(3)]:col-span-2");
  });
});

describe("Role dashboards with the third panel", () => {
  it("places Top Contributors, Completion Trends and Task Status Distribution in order", () => {
    const { container } = render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        trends={makeTrends()}
        days={7}
        topContributors={contributorState()}
      />,
    );

    const row = container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    const panels = [...row.children];

    expect(panels).toHaveLength(3);
    expect(panels[0].querySelector("h3")).toHaveTextContent("Top Contributors");
    expect(panels[1].querySelector("h3")).toHaveTextContent("Completion Trends");
    expect(panels[2].querySelector("h3")).toHaveTextContent("Task Status Distribution");
  });

  it("keeps the Admin team ranking and the Member self panel in the first slot", () => {
    const admin = render(
      <AdminDashboard
        overview={makeAdminOverview()}
        trends={makeTrends()}
        topContributors={contributorState(
          makeTopContributors([], { role: "ADMIN", scope: "TEAM", eligibleMemberCount: 0 }),
        )}
      />,
    );
    let row = admin.container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    expect([...row.children]).toHaveLength(3);
    expect(row.children[0].querySelector("h3")).toHaveTextContent("Top Contributors");
    admin.unmount();

    const member = render(
      <MemberDashboard
        overview={makeMemberOverview()}
        trends={makeTrends()}
        topContributors={contributorState(makeMemberTopContributors())}
      />,
    );
    row = member.container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    expect([...row.children]).toHaveLength(3);
    expect(row.children[0].querySelector("h3")).toHaveTextContent("Your Contribution");
  });

  it("keeps the measured KPI band, trend buckets and nine-status legend intact", () => {
    const { container } = render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        trends={makeTrends()}
        days={7}
        topContributors={contributorState()}
      />,
    );

    expect(document.querySelectorAll("[data-dashboard-overview-content] article")).toHaveLength(4);
    expect(document.querySelectorAll("[data-trend-bucket]")).toHaveLength(3);

    const statusPanel = container.querySelector("[data-status-distribution]") as HTMLElement;
    expect(statusPanel.querySelectorAll("li")).toHaveLength(9);
    expect(container.textContent).toMatch(/Completed/);
    expect(container.textContent).toMatch(/Revision Required/);
  });

  it("leaves the other panels rendered when the leaderboard request fails", () => {
    const { container } = render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        trends={makeTrends()}
        days={7}
        topContributors={{
          contributors: null,
          loading: false,
          error: new Error("boom"),
          refresh: vi.fn(),
        }}
      />,
    );

    const row = container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    expect([...row.children]).toHaveLength(3);
    expect(container.querySelector("[data-top-contributors-error]")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Completion Trends" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Task Status Distribution" })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-dashboard-overview-content] article")).toHaveLength(4);
  });

  it("falls back to two panels when no leaderboard state is supplied", () => {
    const { container } = render(
      <AdminDashboard overview={makeAdminOverview()} trends={makeTrends()} />,
    );

    const row = container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    expect([...row.children]).toHaveLength(2);
    expect(row.textContent).not.toMatch(/Top Contributors/);
  });
});

describe("Styling boundary (UI-D05-C3-B3)", () => {
  const topContributorFiles = readdirSync(path.join(COMPONENT_DIR, "TopContributors"));

  it("adds no stylesheet for the new panel", () => {
    expect(topContributorFiles.filter((file) => file.endsWith(".css"))).toEqual([]);
  });

  it("imports no CSS Module into the new panel files", () => {
    for (const file of topContributorFiles.filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(path.join(COMPONENT_DIR, "TopContributors", file), "utf8");
      expect(source).not.toContain(".module.css");
    }
  });

  it("drives the podium and ranked-list switch from a container query", () => {
    const source = readFileSync(
      path.join(COMPONENT_DIR, "TopContributors/top-contributors.helpers.ts"),
      "utf8",
    );

    expect(source).toContain("@min-[270px]/podium");
    expect(source).toContain("col-start-2");
    expect(source).toContain("col-start-1");
    expect(source).toContain("col-start-3");
  });

  it("leaves the legacy analytical grid module byte-identical in usage", () => {
    const css = readFileSync(path.join(COMPONENT_DIR, "DashboardAnalytics.module.css"), "utf8");

    // The module is untouched; `.modernMiddleGrid` is simply no longer consumed
    // until a separately authorized cleanup removes it.
    expect(css).toMatch(/\.modernMiddleGrid\s*\{/);
    expect(css).toMatch(/\.modernMiddleGrid\s*>\s*:only-child\s*\{/);
  });
});
