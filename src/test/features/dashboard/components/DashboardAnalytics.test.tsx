import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CompletionTrendChart,
  DashboardRecentActivity,
  DashboardRecentNotifications,
} from "@/features/dashboard/components/DashboardAnalytics";
import {
  makeAdminOverview,
  makeEmptyAdminOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";
import {
  SuperAdminOperationalDetails,
  AdminOperationalDetails,
} from "@/test/support/render/operational-details";

describe("DashboardAnalytics components", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders supported Super Admin values and marks metrics the payload never contains as unavailable", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    // Supported values are rendered exactly as the backend reports them.
    expect(screen.getByText("47.25%")).toBeInTheDocument();
    expect(screen.getByText("Total: 100")).toBeInTheDocument();
    expect(screen.getByText("88")).toBeInTheDocument();
    expect(screen.getAllByText("17")[0]).toBeInTheDocument();

    // Admins and Members are counted together, so the headline says People.
    expect(screen.getByText("33 People")).toBeInTheDocument();
    expect(screen.queryByText("33 Members")).not.toBeInTheDocument();

    // UI-D04-A: no team count, due-soon, on-time rate or average completion is
    // returned for this role, so none of them may be presented as a zero.
    expect(screen.getByText("— Teams")).toBeInTheDocument();
    expect(screen.queryByText("4 Teams")).not.toBeInTheDocument();
    expect(screen.queryByText("11")).not.toBeInTheDocument();
    expect(screen.queryByText("0 min")).not.toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBe(3);
  });

  it("keeps a genuine Super Admin zero as a zero on the retained cards", () => {
    render(
      <SuperAdminOperationalDetails overview={makeSuperAdminOverview({ cancelledTasks: 0 })} />,
    );

    expect(screen.getAllByText("0").length).toBeGreaterThan(0);
  });

  it("renders Admin zero values without inventing on-time or average completion zeros", () => {
    render(<AdminOperationalDetails overview={makeEmptyAdminOverview()} />);

    expect(screen.getByText("0 Teams")).toBeInTheDocument();
    expect(screen.getByText("0 Members")).toBeInTheDocument();
    expect(screen.getByText("Total: 0")).toBeInTheDocument();

    const [, , completionCard] = screen.getAllByRole("article");

    // Exactly one 0% (the measured completion rate); the two unsupported
    // metrics are em dashes instead of fabricated zeros.
    expect(within(completionCard).getAllByText("0%")).toHaveLength(1);
    expect(within(completionCard).getAllByText("—")).toHaveLength(2);
    expect(screen.queryByText("0 min")).not.toBeInTheDocument();
  });

  it("keeps Admin supported metrics intact when they are non-zero", () => {
    render(<AdminOperationalDetails overview={makeAdminOverview()} />);

    expect(screen.getByText("72.5%")).toBeInTheDocument();
    expect(screen.getByText("2 Teams")).toBeInTheDocument();
    expect(screen.getByText("8 Members")).toBeInTheDocument();
    expect(screen.getByText("Total: 40")).toBeInTheDocument();
  });

  it("renders embedded Activity preview without fetching Activity data", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    render(
      <DashboardRecentActivity
        activities={[
          {
            id: "activity-1",
            actorId: null,
            action: "SOME_FUTURE_ACTION",
            entityType: "TASK",
            entityId: "task-1",
            metadata: null,
            createdAt: "2026-08-23T00:00:00.000Z",
            actor: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("Some Future Action")).toBeInTheDocument();
    expect(screen.getByText(/View all Activity/i)).toHaveAttribute("href", "/activity");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("renders embedded Notifications as read-only without fetching or mutating", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    render(
      <DashboardRecentNotifications
        notifications={[
          {
            id: "notification-1",
            actorId: null,
            type: "FUTURE_NOTIFICATION",
            title: "A useful notice",
            body: "There is something to review.",
            targetType: "TASK",
            targetId: "task-1",
            readAt: null,
            resolvedAt: null,
            resolution: null,
            actionState: "ACTIONABLE",
            createdAt: "2026-08-23T00:00:00.000Z",
            isRead: false,
            actor: null,
          },
        ]}
      />,
    );

    expect(screen.getByText("A useful notice")).toBeInTheDocument();
    expect(screen.getByText(/View all Notifications/i)).toHaveAttribute("href", "/notifications");
    expect(screen.queryByRole("button", { name: /mark/i })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("preserves zero trend buckets and renders all-zero data safely", () => {
    render(
      <CompletionTrendChart
        points={[
          { date: "2026-08-21", completedTasks: 0 },
          { date: "2026-08-22", completedTasks: 0 },
          { date: "2026-08-23", completedTasks: 0 },
        ]}
      />,
    );

    expect(screen.getByText("Aug 21")).toBeInTheDocument();
    expect(screen.getByText("Aug 22")).toBeInTheDocument();
    expect(screen.getByText("Aug 23")).toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });
});
