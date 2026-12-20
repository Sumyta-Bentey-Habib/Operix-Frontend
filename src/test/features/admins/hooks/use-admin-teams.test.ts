import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAdminTeams } from "@/features/admins/hooks/use-admin-teams";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
}));

vi.mock("@/features/teams/api/team.api", () => ({
  teamApi: { list: mocks.list },
}));

const team = (id: string, name: string, adminId: string) => ({
  id,
  name,
  adminId,
  createdAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-01T00:00:00.000Z",
});

const page = (
  data: ReturnType<typeof team>[],
  pageNumber: number,
  total: number,
  totalPages: number,
) => ({
  data,
  meta: { page: pageNumber, limit: 100, total, totalPages },
});

describe("useAdminTeams", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads every page and keeps only the Admin's Teams", async () => {
    mocks.list
      .mockResolvedValueOnce(
        page([team("t1", "Operations", "admin-1"), team("t2", "Other", "admin-2")], 1, 3, 2),
      )
      .mockResolvedValueOnce(page([team("t3", "Quality", "admin-1")], 2, 3, 2));

    const { result } = renderHook(() => useAdminTeams("admin-1"));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.teams).toEqual([
      { id: "t1", name: "Operations" },
      { id: "t3", name: "Quality" },
    ]);
    expect(mocks.list).toHaveBeenNthCalledWith(
      1,
      { page: 1, limit: 100 },
      { signal: expect.any(AbortSignal) as AbortSignal },
    );
    expect(mocks.list).toHaveBeenNthCalledWith(
      2,
      { page: 2, limit: 100 },
      { signal: expect.any(AbortSignal) as AbortSignal },
    );
  });

  it("reports a failed read instead of claiming no Teams", async () => {
    mocks.list.mockRejectedValueOnce(new Error("boom"));

    const { result } = renderHook(() => useAdminTeams("admin-1"));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.teams).toEqual([]);
    expect(result.current.error).toBeTruthy();
  });

  it("does not read Teams without an Admin id", () => {
    const { result } = renderHook(() => useAdminTeams(null));

    expect(result.current.teams).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(mocks.list).not.toHaveBeenCalled();
  });
});
