import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDashboardTopContributors } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import { makeMemberTopContributors, makeTopContributors } from "@/test/support/fixtures/dashboard";

/**
 * Independent Top Contributors read (UI-D05-C3-B3).
 *
 * The hook owns its own request lifecycle so a leaderboard failure cannot blank
 * the KPI band, the Completion Trend or the Task Status Distribution. These cases
 * pin that lifecycle: gating, single issue, retry, abort and stale-response
 * protection.
 */

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const deferred = () => {
  let resolve!: (value: Response) => void;
  const promise = new Promise<Response>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useDashboardTopContributors", () => {
  it("issues no request before the viewer is known", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const { result } = renderHook(() => useDashboardTopContributors(false));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.contributors).toBeNull();
  });

  it("reads the fixed backend endpoint once and exposes the payload", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(makeTopContributors()));

    const { result } = renderHook(() => useDashboardTopContributors(true, "SUPER_ADMIN:u1"));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5000/api/v1/dashboard/top-contributors",
    );
    // No client-controlled scope, role, team or window parameter is sent.
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).body).toBeUndefined();
    expect(result.current.contributors?.entries).toHaveLength(3);
    expect(result.current.error).toBeNull();
  });

  it("does not re-issue the request when nothing relevant changed", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(makeTopContributors()));

    const { result, rerender } = renderHook(() => useDashboardTopContributors(true, "ADMIN:u2"));
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender();
    await act(async () => {
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("re-reads when the authenticated viewer changes", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse(makeTopContributors()));

    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useDashboardTopContributors(true, key),
      { initialProps: { key: "SUPER_ADMIN:u1" } },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({ key: "ADMIN:u2" });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("hides the previous viewer's ranking on the next render, before the new read resolves", async () => {
    const pending = deferred();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(makeTopContributors()))
      .mockReturnValueOnce(pending.promise);

    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useDashboardTopContributors(true, key),
      { initialProps: { key: "SUPER_ADMIN:u1" } },
    );
    await waitFor(() => expect(result.current.contributors?.entries).toHaveLength(3));

    rerender({ key: "MEMBER:u2" });

    // Same commit as the viewer change: the organization ranking is already gone.
    expect(result.current.contributors).toBeNull();
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    // Still pending, so the new viewer keeps the skeleton rather than old data.
    expect(result.current.contributors).toBeNull();
    expect(result.current.loading).toBe(true);
  });

  it("never exposes the previous viewer's ranking when the new viewer's read fails", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(makeTopContributors()))
      .mockRejectedValueOnce(new TypeError("network down"));

    const { result, rerender } = renderHook(
      ({ key }: { key: string }) => useDashboardTopContributors(true, key),
      { initialProps: { key: "SUPER_ADMIN:u1" } },
    );
    await waitFor(() => expect(result.current.contributors?.eligibleMemberCount).toBe(7));

    rerender({ key: "ADMIN:u2" });
    await waitFor(() => expect(result.current.error).not.toBeNull());

    // A failure tells the truth about the request and surrenders prior-viewer data.
    expect(result.current.contributors).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("surfaces a failure and recovers on retry without dropping the last payload", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(makeTopContributors()))
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(jsonResponse(makeMemberTopContributors()));

    const { result } = renderHook(() => useDashboardTopContributors(true, "MEMBER:u3"));
    await waitFor(() => expect(result.current.contributors).not.toBeNull());

    await act(async () => {
      await expect(result.current.refresh()).resolves.toBeUndefined();
    });
    expect(result.current.error).not.toBeNull();

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBeNull();
    expect(result.current.contributors?.scope).toBe("SELF");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("aborts the in-flight request on unmount and never commits its result", async () => {
    let captured: AbortSignal | undefined;

    vi.spyOn(globalThis, "fetch").mockImplementation((_input, init) => {
      captured = init?.signal ?? undefined;
      return new Promise<Response>((_resolve, reject) => {
        captured?.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        );
      });
    });

    const { unmount } = renderHook(() => useDashboardTopContributors(true, "SUPER_ADMIN:u4"));
    await waitFor(() => expect(captured).toBeDefined());
    expect(captured?.aborted).toBe(false);

    unmount();
    expect(captured?.aborted).toBe(true);
  });

  it("ignores a superseded response so an older payload cannot overwrite a newer one", async () => {
    const first = deferred();
    const second = deferred();
    const stale = makeTopContributors([], { eligibleMemberCount: 1 });
    const fresh = makeTopContributors([], { eligibleMemberCount: 26 });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useDashboardTopContributors(true, "SUPER_ADMIN:u5"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    act(() => {
      void result.current.refresh();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    await act(async () => {
      second.resolve(jsonResponse(fresh));
    });
    await waitFor(() => expect(result.current.contributors?.eligibleMemberCount).toBe(26));

    await act(async () => {
      first.resolve(jsonResponse(stale));
    });
    expect(result.current.contributors?.eligibleMemberCount).toBe(26);
  });
});
