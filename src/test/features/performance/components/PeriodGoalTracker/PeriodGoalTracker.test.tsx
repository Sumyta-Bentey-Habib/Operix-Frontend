import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PeriodGoalTracker } from "@/features/performance/components/PeriodGoalTracker/PeriodGoalTracker";
import type { KpiPeriodPerformance } from "@/features/performance/api/kpi-workspace.api";

const mocks = vi.hoisted(() => ({
  useKpiPeriods: vi.fn(),
}));

vi.mock("@/features/performance/hooks/use-kpi-periods", () => ({
  useKpiPeriods: mocks.useKpiPeriods,
}));

const monthlyData: KpiPeriodPerformance = {
  cadence: "MONTHLY",
  period: "2026-12",
  currentPeriod: "2026-12",
  timezone: "Asia/Dhaka",
  targets: [
    {
      id: "target-1",
      team: { id: "team-1", name: "Operations" },
      period: "2026-12",
      cadence: "MONTHLY",
      metric: "COMPLETED_TASKS",
      target: 2,
      actual: 2,
      variance: 0,
      attainment: 100,
      met: true,
      remaining: 0,
      unavailableReason: null,
      goalAchieved: true,
    },
    {
      id: "target-2",
      team: { id: "team-1", name: "Operations" },
      period: "2026-12",
      cadence: "MONTHLY",
      metric: "ON_TIME_COMPLETION_RATE",
      target: 90,
      actual: null,
      variance: null,
      attainment: null,
      met: null,
      remaining: null,
      unavailableReason: "NO_COMPLETED_WITH_DEADLINE",
      goalAchieved: false,
    },
  ],
  history: [
    { period: "2026-11", configured: 1, measurable: 1, met: 1, percent: 100, goalAchieved: true },
    { period: "2026-12", configured: 2, measurable: 1, met: 1, percent: 100, goalAchieved: true },
  ],
  insights: ["1 of 1 measurable targets met for 2026-12."],
  recommendations: ["Check whether completed work has recorded deadlines."],
};

describe("PeriodGoalTracker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useKpiPeriods.mockReturnValue({
      data: monthlyData,
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
  });

  it("renders goal achievement, counts, remaining target and unavailable reason truthfully", () => {
    render(<PeriodGoalTracker teamId="team-1" />);

    expect(screen.getByRole("heading", { name: "Weekly & Monthly Goals" })).toBeInTheDocument();
    expect(screen.getByText("Goal achieved — great work!")).toBeInTheDocument();
    expect(screen.getAllByText("2 Tasks").length).toBeGreaterThan(0);
    expect(screen.getByText(/\/ 2 Tasks/)).toBeInTheDocument();
    expect(screen.getAllByText("100%").length).toBeGreaterThan(0);
    expect(
      screen.getByText("No completed Tasks with recorded deadlines in this period."),
    ).toBeInTheDocument();
    expect(screen.getByText("Last 6 months")).toBeInTheDocument();
    expect(
      screen.getByText("Target met; completions continue to be counted for this period."),
    ).toBeInTheDocument();
  });

  it("switches cadence and requests the previous period only after current data exists", () => {
    const { rerender } = render(<PeriodGoalTracker teamId="team-1" />);
    expect(mocks.useKpiPeriods).toHaveBeenLastCalledWith("team-1", "MONTHLY", undefined);

    fireEvent.click(screen.getByRole("button", { name: "Previous Month" }));
    expect(mocks.useKpiPeriods).toHaveBeenLastCalledWith("team-1", "MONTHLY", "2026-11");

    fireEvent.click(screen.getByRole("button", { name: "Weekly" }));
    expect(mocks.useKpiPeriods).toHaveBeenLastCalledWith("team-1", "WEEKLY", undefined);
    rerender(<PeriodGoalTracker teamId="team-1" />);
    expect(screen.getByRole("button", { name: "This Week" })).toBeInTheDocument();
  });

  it("shows an explanatory no-target state and isolated error retry", () => {
    mocks.useKpiPeriods.mockReturnValue({
      data: { ...monthlyData, targets: [], history: [], insights: [] },
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
    const { rerender } = render(<PeriodGoalTracker teamId="team-1" />);
    expect(screen.getByText(/No monthly targets configured/)).toBeInTheDocument();

    const refresh = vi.fn();
    mocks.useKpiPeriods.mockReturnValue({
      data: null,
      loading: false,
      error: new Error("failed"),
      refresh,
    });
    rerender(<PeriodGoalTracker teamId="team-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refresh).toHaveBeenCalled();
  });
});
