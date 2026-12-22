import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { taskApi } from "@/features/tasks/api/task.api";
import { useBulkRecipientPreview } from "@/features/tasks/hooks/use-bulk-recipient-preview";
import type { BulkRecipientPreviewResponse } from "@/features/tasks/types/task.types";

const preview = (
  overrides: Partial<BulkRecipientPreviewResponse["eligibility"]> = {},
  counts: { admins: number; members: number } = { admins: 1, members: 1 },
): BulkRecipientPreviewResponse => ({
  scope: "GLOBAL",
  team: null,
  eligibility: {
    status: "ELIGIBLE",
    reason: null,
    counts: { ...counts, teamlessMembers: 0, eligible: counts.admins + counts.members, blocked: 0 },
    blocked: [],
    blockedTruncated: false,
    ...overrides,
  },
  reviewers: [],
  reviewersTruncated: false,
});

describe("useBulkRecipientPreview", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("does not request anything until the configuration is complete", () => {
    const spy = vi.spyOn(taskApi, "previewBulkRecipients");

    const { result } = renderHook(() =>
      useBulkRecipientPreview({ enabled: true, scope: "TEAM", teamId: null }),
    );

    expect(result.current.status).toBe("idle");
    expect(spy).not.toHaveBeenCalled();
  });

  it("loads the recipient summary for a complete configuration", async () => {
    const spy = vi.spyOn(taskApi, "previewBulkRecipients").mockResolvedValue(preview());

    const { result } = renderHook(() =>
      useBulkRecipientPreview({ enabled: true, scope: "GLOBAL", teamId: null }),
    );

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.data?.eligibility.counts).toMatchObject({
      admins: 1,
      members: 1,
    });
    expect(spy).toHaveBeenCalledWith(
      { scope: "GLOBAL", recipientMode: "EVERYONE" },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("ignores a stale response after the Team changes", async () => {
    let resolveFirst: (value: BulkRecipientPreviewResponse) => void = () => {};
    const first = new Promise<BulkRecipientPreviewResponse>((resolve) => {
      resolveFirst = resolve;
    });
    vi.spyOn(taskApi, "previewBulkRecipients")
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce(preview({}, { admins: 2, members: 3 }));

    const { result, rerender } = renderHook(
      (props: { scope: "TEAM" | "GLOBAL"; teamId: string | null }) =>
        useBulkRecipientPreview({ enabled: true, ...props }),
      { initialProps: { scope: "GLOBAL", teamId: null } },
    );

    await waitFor(() => expect(result.current.status).toBe("loading"));
    rerender({ scope: "TEAM", teamId: "team-2" });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.data?.eligibility.counts.members).toBe(3);

    await act(async () => {
      resolveFirst(preview({}, { admins: 1, members: 1 }));
      await first;
    });

    // The superseded request must not overwrite the newer Team's answer.
    expect(result.current.data?.eligibility.counts.members).toBe(3);
  });

  it("clears the preview when the configuration is disabled", async () => {
    vi.spyOn(taskApi, "previewBulkRecipients").mockResolvedValue(preview());

    const { result, rerender } = renderHook(
      (props: { enabled: boolean }) =>
        useBulkRecipientPreview({
          enabled: props.enabled,
          scope: "GLOBAL",
          teamId: null,
        }),
      { initialProps: { enabled: true } },
    );

    await waitFor(() => expect(result.current.status).toBe("ready"));
    rerender({ enabled: false });

    await waitFor(() => expect(result.current.status).toBe("idle"));
    expect(result.current.data).toBeNull();
  });

  it("surfaces a readable message when the preview request fails", async () => {
    vi.spyOn(taskApi, "previewBulkRecipients").mockRejectedValue(
      new OperixApiError("Forbidden", {
        status: 403,
        code: "FORBIDDEN",
        details: null,
      }),
    );

    const { result } = renderHook(() =>
      useBulkRecipientPreview({ enabled: true, scope: "GLOBAL", teamId: null }),
    );

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.message).toBe("You do not have permission to perform this action.");
    expect(result.current.data).toBeNull();
  });
});
