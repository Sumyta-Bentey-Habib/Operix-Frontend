import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useActivities } from "@/features/activities/hooks/use-activities";
import type { OperixViewer } from "@/types/auth";

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const adminViewer: OperixViewer = {
  userId: "admin-1",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1"] },
};

describe("useActivities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads activities and exposes applied filters and hasLoaded", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }),
    );

    const { result } = renderHook(() => useActivities(adminViewer));

    expect(result.current.loading).toBe(true);
    expect(result.current.hasLoaded).toBe(false);
    expect(result.current.appliedFilters).toEqual({
      action: "",
      entityType: "",
      actorId: "",
      from: "",
      to: "",
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.hasLoaded).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/activities?page=1&limit=20");
  });

  it("requests the selected page and resets page to 1 when filters apply", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get("page") ?? "1");
      return Promise.resolve(
        jsonResponse({
          data: [],
          meta: { page, limit: 20, total: 21, totalPages: 2 },
        }),
      );
    });

    const { result } = renderHook(() => useActivities(adminViewer));
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.meta.page).toBe(2));
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("page=2&limit=20");

    act(() =>
      result.current.setDraftFilters((current) => ({
        ...current,
        action: "TASK_SUBMITTED",
        entityType: "TASK",
      })),
    );
    act(() => result.current.applyFilters());

    await waitFor(() => expect(result.current.appliedFilters.entityType).toBe("TASK"));
    expect(result.current.page).toBe(1);
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain("page=1");
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain("action=TASK_SUBMITTED");
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain("entityType=TASK");
  });

  it("keeps applied filters and sends no request for an invalid date range", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
      );

    const { result } = renderHook(() => useActivities(adminViewer));
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() =>
      result.current.setDraftFilters((current) => ({
        ...current,
        from: "2026-12-17T10:00",
        to: "2026-12-16T10:00",
      })),
    );
    act(() => result.current.applyFilters());

    expect(result.current.filterError).toBe("From must be earlier than or equal to To.");
    expect(result.current.appliedFilters.from).toBe("");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});
