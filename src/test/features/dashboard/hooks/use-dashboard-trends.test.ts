import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDashboardTrends } from "@/features/dashboard/hooks/use-dashboard-trends";
import { makeTrends } from "@/test/support/fixtures/dashboard";

const getTrends = vi.hoisted(() => vi.fn());

vi.mock("@/features/dashboard/api/dashboard.api", () => ({
  dashboardApi: { getTrends },
}));

describe("useDashboardTrends windows", () => {
  beforeEach(() => {
    getTrends.mockReset();
  });

  it.each([7, 30, 90] as const)("requests the %s-day window", async (days) => {
    getTrends.mockResolvedValue(makeTrends());
    renderHook(() => useDashboardTrends(days));

    await waitFor(() => expect(getTrends).toHaveBeenCalledWith({ days }, expect.anything()));
  });

  it("never offers one window's buckets under another selection", async () => {
    const week = makeTrends();
    getTrends.mockResolvedValueOnce(week).mockRejectedValueOnce(new Error("down"));
    const { result } = renderHook(() => useDashboardTrends(7));
    await waitFor(() => expect(result.current.trends).toBe(week));

    act(() => result.current.setDays(30));
    expect(result.current.trends).toBeNull();
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.trends).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});
