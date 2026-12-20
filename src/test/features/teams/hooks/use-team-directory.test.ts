import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTeamDirectory } from "@/features/teams/hooks/use-team-directory";
import type { TeamDirectoryRow } from "@/features/teams/types/team.types";

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const makeRow = (index: number): TeamDirectoryRow => ({
  id: `team-${index}`,
  name: `Team ${String(index).padStart(3, "0")}`,
  adminId: `admin-${index}`,
  adminName: `Admin ${index}`,
  createdAt: "2026-08-23T00:00:00.000Z",
  updatedAt: "2026-08-23T00:00:00.000Z",
  memberCount: 1,
  activeTasks: 1,
  overdueTasks: 0,
  reviewQueueTasks: 0,
  revisionRequiredTasks: 0,
  objectiveCount: 0,
});

const totals = {
  teamCount: 7,
  memberCount: 7,
  activeTasks: 7,
  overdueTasks: 0,
  teamsAtRisk: 0,
};

describe("useTeamDirectory", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests four Teams per page by default and follows server pagination", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get("page") ?? "1");
      const limit = Number(url.searchParams.get("limit") ?? "4");
      const start = (page - 1) * limit;
      return jsonResponse({
        scope: "ORGANIZATION",
        data: Array.from({ length: Math.min(limit, 7 - start) }, (_, i) => makeRow(start + i + 1)),
        meta: { page, limit, total: 7, totalPages: 2 },
        totals,
      });
    });

    const { result } = renderHook(() => useTeamDirectory());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/teams/directory?page=1&limit=4");
    expect(result.current.rows).toHaveLength(4);
    expect(result.current.meta).toEqual({ page: 1, limit: 4, total: 7, totalPages: 2 });

    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.meta.page).toBe(2));
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/teams/directory?page=2&limit=4");
    expect(result.current.rows).toHaveLength(3);
  });

  it("walks every scoped page when fetching the complete collection for filters", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get("page") ?? "1");
      const limit = Number(url.searchParams.get("limit") ?? "100");
      const start = (page - 1) * limit;
      return jsonResponse({
        scope: "ORGANIZATION",
        data: Array.from({ length: Math.min(limit, 105 - start) }, (_, i) =>
          makeRow(start + i + 1),
        ),
        meta: { page, limit, total: 105, totalPages: 2 },
        totals: { ...totals, teamCount: 105 },
      });
    });

    const { result } = renderHook(() => useTeamDirectory(1, 4, { fetchAll: true }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/teams/directory?page=1&limit=100");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/teams/directory?page=2&limit=100");
    expect(result.current.rows).toHaveLength(105);
    expect(result.current.rows[104]?.id).toBe("team-105");

    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.page).toBe(2));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("clamps a stale page to the last page returned by the server", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get("page") ?? "1");
      return jsonResponse({
        scope: "ORGANIZATION",
        data: page === 1 ? [makeRow(1)] : [],
        meta: { page, limit: 4, total: 1, totalPages: 1 },
        totals: { ...totals, teamCount: 1 },
      });
    });

    const { result } = renderHook(() => useTeamDirectory(2, 4));
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    expect(result.current.page).toBe(1);
    expect(result.current.meta.page).toBe(1);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
