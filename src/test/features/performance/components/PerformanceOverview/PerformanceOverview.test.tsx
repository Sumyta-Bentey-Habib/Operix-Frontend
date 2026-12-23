import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PerformanceOverview } from "@/features/performance/components/PerformanceOverview/PerformanceOverview";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  download: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock("@/features/files/utils/browser-download", () => ({
  triggerBrowserDownload: mocks.download,
}));

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const emptyKpiWorkspace = {
  period: "2026-12",
  currentPeriod: "2026-12",
  objectives: [],
  objectivesTruncated: false,
  targets: [],
  monthly: [],
  insights: [],
  recommendations: [],
};

const statusCounts = {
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

const priorityCounts = {
  LOW: 0,
  MEDIUM: 0,
  HIGH: 0,
  URGENT: 0,
};

const memberDetail = {
  member: {
    id: "member-1",
    name: "Member One",
    employeeId: null,
    designation: null,
    status: "ACTIVE",
    teamId: null,
    teamName: null,
  },
  performance: {
    totalTasks: 0,
    eligibleTasks: 0,
    completedTasks: 0,
    cancelledTasks: 0,
    completionRate: null,
    onTimeCompleted: 0,
    lateCompleted: 0,
    completedWithDeadline: 0,
    completedWithoutDeadline: 0,
    onTimeRate: null,
    revisionCount: 0,
    tasksWithRevision: 0,
    averageCompletionMinutes: null,
    completionTimeSampleCount: 0,
  },
  workload: {
    activeTasks: 0,
    overdueTasks: 0,
    statusCounts,
    activePriorityCounts: priorityCounts,
  },
  metricContext: {
    performanceWindow: "ALL_TIME",
    asOf: "2026-08-24T00:00:00.000Z",
  },
};

describe("PerformanceOverview", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("loads MEMBER performance through own detail endpoint, never list endpoint", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/performance/members/member-1")) return jsonResponse(memberDetail);
      if (url.pathname.endsWith("/dashboard/trends")) {
        return jsonResponse({
          role: "MEMBER",
          context: memberDetail.metricContext,
          days: Number(url.searchParams.get("days") ?? 30),
          completionTrend: [],
        });
      }
      return jsonResponse({
        data: [],
        meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
      });
    });
    mocks.useAuth.mockReturnValue({
      hydrationStatus: "AUTHENTICATED",
      viewer: {
        userId: "member-1",
        role: "MEMBER",
        status: "ACTIVE",
        scope: { type: "MEMBER", teamId: "team-1" },
      },
    });

    render(<PerformanceOverview />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "My KPI & Performance" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock.mock.calls.map(([input]) => String(input))).toContain(
        "http://localhost:5000/api/v1/performance/members/member-1",
      ),
    );
    expect(
      fetchMock.mock.calls
        .map(([input]) => new URL(String(input)).pathname)
        .filter((path) => path === "/api/v1/performance/members"),
    ).toEqual([]);
  });

  it("keeps the KPI workspace and filters without mounting either bottom performance section", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input).includes("/kpi/workspace")
        ? jsonResponse(emptyKpiWorkspace)
        : jsonResponse({
            data: [],
            meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
          }),
    );
    mocks.useAuth.mockReturnValue({
      hydrationStatus: "AUTHENTICATED",
      viewer: {
        userId: "super-1",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        scope: { type: "GLOBAL" },
      },
    });

    render(<PerformanceOverview />);

    expect(await screen.findByRole("heading", { level: 1, name: "KPIs" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(await screen.findByRole("combobox", { name: "Team" })).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Member Performance list" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Team Performance picker" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "KPI Trend Over Time" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Team Performance Comparison" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "KPI Status Split" })).toBeInTheDocument();
    for (const name of [
      "Objective Progress",
      "Target vs Actual & Variance",
      "Leaderboard",
      "Monthly Goal Attainment",
      "Insights & Recommended Actions",
    ]) {
      expect(screen.getByRole("region", { name })).toBeInTheDocument();
    }
    expect(await screen.findByText("No objectives configured in this scope.")).toBeInTheDocument();
    expect(screen.getByText("No targets configured for this month and scope.")).toBeInTheDocument();
    // UI-CAL-S1: the native month input is gone; the trigger keeps the period.
    expect(screen.getByRole("button", { name: "KPI month: Dec 2026" })).toBeInTheDocument();
    expect(document.querySelector('input[type="month"]')).toBeNull();
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls).toContain("http://localhost:5000/api/v1/dashboard/trends?days=30");
    expect(urls.filter((url) => new URL(url).pathname === "/api/v1/teams")).toHaveLength(1);
    expect(urls.some((url) => new URL(url).pathname.startsWith("/api/v1/performance/"))).toBe(
      false,
    );
  });

  it.each(["SUPER_ADMIN", "ADMIN"] as const)(
    "preserves Team filtering scope for %s",
    async (role) => {
      mocks.useAuth.mockReturnValue({
        hydrationStatus: "AUTHENTICATED",
        viewer: {
          userId: "viewer-1",
          role,
          status: "ACTIVE",
          scope: role === "ADMIN" ? { type: "ADMIN", teamIds: ["team-1"] } : { type: "GLOBAL" },
        },
      });
      const team = {
        id: "team-1",
        name: "Quality Assurance",
        updatedAt: "2026-08-24T00:00:00.000Z",
      };
      const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const url = new URL(String(input));
        if (url.pathname.endsWith("/kpi/workspace")) return jsonResponse(emptyKpiWorkspace);
        if (url.pathname.endsWith("/exports/performance/members")) {
          return new Response("workbook", { status: 200 });
        }
        const isTeamRequest = url.pathname.endsWith("/teams");
        return jsonResponse({
          data: isTeamRequest ? [team] : [],
          meta: { page: 1, limit: 20, total: isTeamRequest ? 1 : 0, totalPages: 1 },
          metricContext: memberDetail.metricContext,
        });
      });

      render(<PerformanceOverview />);
      await screen.findByText("No objectives configured in this scope.");
      if (role === "ADMIN") {
        expect(screen.queryByRole("combobox", { name: "Team" })).not.toBeInTheDocument();
        expect(
          fetchMock.mock.calls
            .map(([input]) => String(input))
            .filter((url) => new URL(url).pathname === "/api/v1/performance/members"),
        ).toEqual([]);
        return;
      }

      selectGlideOption(screen.getByRole("combobox", { name: "Team" }), "Quality Assurance");
      await waitFor(() =>
        expect(fetchMock.mock.calls.map(([input]) => String(input))).toContain(
          "http://localhost:5000/api/v1/kpi/workspace?teamId=team-1",
        ),
      );
      fireEvent.click(screen.getByRole("button", { name: "Export XLSX" }));
      await waitFor(() => expect(mocks.download).toHaveBeenCalledOnce());
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain(
        "http://localhost:5000/api/v1/exports/performance/members?format=xlsx&teamId=team-1",
      );
      expect(urls.some((url) => new URL(url).pathname === "/api/v1/performance/members")).toBe(
        false,
      );
    },
  );

  it("shows count, rate, and status values from the scoped snapshot without fabricating unavailable rates", async () => {
    mocks.useAuth.mockReturnValue({
      hydrationStatus: "AUTHENTICATED",
      viewer: {
        userId: "admin-1",
        role: "ADMIN",
        status: "ACTIVE",
        scope: { type: "ADMIN", teamIds: [] },
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const { pathname } = new URL(String(input));
      if (pathname.endsWith("/kpi/workspace"))
        return jsonResponse({
          ...emptyKpiWorkspace,
          objectives: [
            {
              id: "o1",
              title: "Improve throughput",
              team: null,
              eligible: 2,
              completed: 1,
              progress: 50,
            },
          ],
          monthly: [{ period: "2026-12", configured: 1, measurable: 1, met: 0, percent: 0 }],
          targets: [
            {
              id: "t1",
              team: null,
              metric: "COMPLETED_TASKS",
              target: 3,
              actual: 0,
              variance: -3,
              attainment: 0,
            },
          ],
          recommendations: ["Review workload."],
        });
      if (pathname.endsWith("/dashboard/overview")) {
        return jsonResponse({
          role: "ADMIN",
          kpis: {
            totalTasks: 4,
            completedTasks: 1,
            activeTasks: 3,
            overdueTasks: 0,
            completionRate: 25,
            onTimeRate: null,
          },
          taskStatusCounts: { ...statusCounts, COMPLETED: 1, ASSIGNED: 3 },
        });
      }
      if (pathname.endsWith("/dashboard/workload")) {
        return jsonResponse({
          role: "ADMIN",
          teamSummary: { workload: { activeTasks: 3, overdueTasks: 0 } },
        });
      }
      return jsonResponse({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
        metricContext: memberDetail.metricContext,
      });
    });

    render(<PerformanceOverview />);

    expect(
      await within(screen.getByLabelText("Executive KPIs")).findByText("25%"),
    ).toBeInTheDocument();
    expect(screen.getByText("On-Time Completion").parentElement).toHaveTextContent("—");
    expect(screen.getByText("Overdue Tasks").parentElement).toHaveTextContent("0");
    expect(await screen.findByText("Assigned")).toBeInTheDocument();
    const teamPanel = within(screen.getByRole("region", { name: "Team Performance Comparison" }));
    expect(await teamPanel.findByText("3")).toBeInTheDocument();
    expect(teamPanel.queryByRole("link")).not.toBeInTheDocument();
    expect(await screen.findByText("Improve throughput")).toBeInTheDocument();
    expect(
      within(
        within(screen.getByRole("region", { name: "Monthly Goal Attainment" })).getByRole(
          "listitem",
        ),
      ).getByText("0%"),
    ).toBeInTheDocument();
    expect(screen.getByText("Review workload.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Set Target" })).not.toBeInTheDocument();
  });

  it("saves objectives and targets as Super Admin and reloads the canonical workspace", async () => {
    mocks.useAuth.mockReturnValue({
      hydrationStatus: "AUTHENTICATED",
      viewer: {
        userId: "super-1",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        scope: { type: "GLOBAL" },
      },
    });
    let created = false;
    let targetSaved = false;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, detail) => {
      const { pathname } = new URL(String(input));
      if (pathname.endsWith("/kpi/objectives") && detail?.method === "POST") {
        created = true;
        return jsonResponse({ id: "objective-1" });
      }
      if (pathname.endsWith("/kpi/targets") && detail?.method === "PUT") {
        targetSaved = true;
        return jsonResponse({ id: "target-1" });
      }
      if (pathname.endsWith("/kpi/workspace")) {
        return jsonResponse({
          ...emptyKpiWorkspace,
          objectives: created
            ? [
                {
                  id: "objective-1",
                  title: "Close backlog",
                  team: null,
                  eligible: 1,
                  completed: 0,
                  progress: 0,
                },
              ]
            : [],
          targets: targetSaved
            ? [
                {
                  id: "target-1",
                  team: null,
                  metric: "COMPLETED_TASKS",
                  target: 10,
                  actual: 2,
                  variance: -8,
                  attainment: 20,
                },
              ]
            : [],
        });
      }
      return jsonResponse({
        data: pathname.endsWith("/tasks")
          ? [{ id: "task-1", title: "Review backlog", referenceCode: "TASK-1", status: "ASSIGNED" }]
          : [],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        metricContext: memberDetail.metricContext,
      });
    });

    render(<PerformanceOverview />);
    fireEvent.click(await screen.findByRole("button", { name: "Create Objective" }));
    const objective = within(screen.getByRole("dialog"));
    fireEvent.change(objective.getByRole("textbox", { name: "Objective title" }), {
      target: { value: "Close backlog" },
    });
    fireEvent.click(await objective.findByRole("checkbox", { name: /Review backlog/ }));
    fireEvent.click(objective.getByRole("button", { name: "Create Objective" }));
    expect(await screen.findByText("Close backlog")).toBeInTheDocument();
    const objectiveCall = fetchMock.mock.calls.find(([input]) =>
      String(input).endsWith("/kpi/objectives"),
    );
    expect(objectiveCall?.[1]?.body).toEqual(
      JSON.stringify({ title: "Close backlog", taskIds: ["task-1"] }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Set Target" }));
    const target = within(screen.getByRole("dialog"));
    fireEvent.change(target.getByRole("spinbutton", { name: "Target" }), {
      target: { value: "10" },
    });
    fireEvent.click(target.getByRole("button", { name: "Save Target" }));
    expect(await screen.findByText("20%")).toBeInTheDocument();
    const targetCall = fetchMock.mock.calls.find(([input]) =>
      String(input).endsWith("/kpi/targets"),
    );
    expect(targetCall?.[1]?.body).toEqual(
      JSON.stringify({
        period: "2026-12",
        cadence: "MONTHLY",
        metric: "COMPLETED_TASKS",
        target: 10,
      }),
    );
  });

  it("lists contributors in backend rank order with real completed counts and no score", async () => {
    mocks.useAuth.mockReturnValue({
      hydrationStatus: "AUTHENTICATED",
      viewer: {
        userId: "super-1",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        scope: { type: "GLOBAL" },
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const { pathname } = new URL(String(input));
      if (pathname.endsWith("/kpi/workspace")) return jsonResponse(emptyKpiWorkspace);
      if (pathname.endsWith("/dashboard/top-contributors")) {
        return jsonResponse({
          role: "SUPER_ADMIN",
          scope: "ORGANIZATION",
          window: { days: 30 },
          eligibleMemberCount: 2,
          self: null,
          entries: [
            { rank: 1, memberId: "b", name: "Zed Ames", teamName: "Quality", completedTasks: 9 },
            { rank: 2, memberId: "a", name: "Amy Bell", teamName: null, completedTasks: 4 },
          ],
        });
      }
      return jsonResponse({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
        metricContext: memberDetail.metricContext,
      });
    });

    render(<PerformanceOverview />);

    const card = within(screen.getByRole("region", { name: "Leaderboard" }));
    await card.findByText("Zed Ames");
    const rows = card.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(/1.*Zed Ames.*Quality.*9/);
    expect(rows[1]).toHaveTextContent(/2.*Amy Bell.*No Team.*4/);
    expect(card.queryByText(/%/)).not.toBeInTheDocument();
  });
});
