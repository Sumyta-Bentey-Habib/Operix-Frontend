import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileActivityList } from "@/features/profile/components/ProfileActivityList";
import type { ActivityRecord } from "@/features/activities/types/activity.types";

const mocks = vi.hoisted(() => ({
  useActivities: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: "a1",
      role: "MEMBER",
      status: "ACTIVE",
      scope: { type: "MEMBER", teamId: "team-1" },
    },
  }),
}));

vi.mock("@/features/activities/hooks/use-activities", () => ({
  useActivities: mocks.useActivities,
}));

const now = new Date().toISOString();

const records: ActivityRecord[] = [
  {
    id: "act-1",
    actorId: "a1",
    action: "PROFILE_UPDATED",
    entityType: "USER",
    entityId: "user-1",
    metadata: { changedFields: ["name"] },
    createdAt: now,
    actor: { id: "user-1", name: "Avijit Dey" },
  },
  {
    id: "act-2",
    actorId: "a1",
    action: "TASK_CREATED",
    entityType: "TASK",
    entityId: "task-1",
    metadata: null,
    createdAt: now,
    actor: { id: "user-1", name: "Avijit Dey" },
  },
];

function hook(overrides: Record<string, unknown> = {}) {
  return {
    activities: records,
    meta: { page: 1, limit: 8, total: records.length, totalPages: 1 },
    loading: false,
    error: null,
    refresh: vi.fn(),
    ...overrides,
  };
}

describe("ProfileActivityList", () => {
  it("renders real action codes and actors", () => {
    mocks.useActivities.mockReturnValue(hook());

    render(<ProfileActivityList limit={8} />);

    expect(screen.getByText("Profile Updated")).toBeInTheDocument();
    expect(screen.getByText("Task Created")).toBeInTheDocument();
    expect(screen.getAllByText(/Avijit Dey/)).toHaveLength(2);
    expect(document.querySelectorAll("time")).toHaveLength(2);
  });

  it("renders the Operix loading state", () => {
    mocks.useActivities.mockReturnValue(hook({ activities: [], loading: true }));

    render(<ProfileActivityList limit={4} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading activity.");
  });

  it("renders an honest empty state", () => {
    mocks.useActivities.mockReturnValue(
      hook({ activities: [], meta: { page: 1, limit: 4, total: 0, totalPages: 0 } }),
    );

    render(<ProfileActivityList limit={4} />);

    expect(screen.getByText("No activity yet")).toBeInTheDocument();
    expect(screen.getByText(/authorized to see/i)).toBeInTheDocument();
  });

  it("renders a retryable error", () => {
    const refresh = vi.fn();
    mocks.useActivities.mockReturnValue(
      hook({ activities: [], loading: false, error: new Error("Activity unavailable."), refresh }),
    );

    render(<ProfileActivityList limit={4} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Activity unavailable.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("requests the provided limit", () => {
    mocks.useActivities.mockReturnValue(hook());

    render(<ProfileActivityList limit={12} />);

    expect(mocks.useActivities).toHaveBeenCalledWith(expect.anything(), 1, 12);
  });
});
