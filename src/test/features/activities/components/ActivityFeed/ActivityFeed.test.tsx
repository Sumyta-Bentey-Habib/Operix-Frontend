import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActivityFeed } from "@/features/activities/components/ActivityFeed/ActivityFeed";
import type { ActivityRecord } from "@/features/activities/types/activity.types";
import {
  formatActivityFilterDate,
  formatActivityGroupDate,
  getActivityDateKey,
} from "@/features/activities/utils/activity-display";
import { formatActivityLocalDateKey } from "@/features/activities/utils/activity-datetime";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const errorResponse = (message = "Unable to load activities right now.") =>
  jsonResponse(
    {
      success: false,
      message,
      error: { code: "INTERNAL_ERROR", message },
    },
    500,
  );

const makeRecord = (overrides: Partial<ActivityRecord> = {}): ActivityRecord => ({
  id: "activity-1",
  actorId: "user-1",
  action: "TASK_SUBMITTED",
  entityType: "TASK",
  entityId: "task-1",
  metadata: { version: 3 },
  createdAt: "2026-12-16T10:42:00.000Z",
  actor: { id: "user-1", name: "Priya Malhotra" },
  ...overrides,
});

const chooseCalendarDay = (label: "From" | "To", dateKey: string) => {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${label} date:`) }));
  const dialog = screen.getByRole("dialog", { name: `${label} date calendar` });
  const day = dialog.querySelector<HTMLButtonElement>(`button[data-day="${dateKey}"]`);
  expect(day).not.toBeNull();
  fireEvent.click(day as HTMLButtonElement);
};

const chooseCalendarTime = (label: "From" | "To", part: "hour" | "minute", value: string) => {
  fireEvent.click(
    screen.getByRole("combobox", {
      name: `${label} ${part === "hour" ? "hour (24-hour)" : "minute"}`,
    }),
  );
  fireEvent.click(screen.getByRole("option", { name: value }));
};

const setViewer = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER") => {
  useAuthMock.mockReturnValue({
    viewer:
      role === "SUPER_ADMIN"
        ? {
            userId: "super-1",
            role: "SUPER_ADMIN",
            status: "ACTIVE",
            scope: { type: "GLOBAL" },
          }
        : role === "ADMIN"
          ? {
              userId: "admin-1",
              role: "ADMIN",
              status: "ACTIVE",
              scope: { type: "ADMIN", teamIds: ["team-1"] },
            }
          : {
              userId: "member-1",
              role: "MEMBER",
              status: "ACTIVE",
              scope: { type: "MEMBER", teamId: "team-1" },
            },
  });
};

describe("ActivityFeed", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthMock.mockReset();
  });

  it("renders backend Activity records without actor hydration", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({
        data: [
          {
            id: "activity-1",
            actorId: null,
            action: "SOME_FUTURE_ACTION",
            entityType: "UNKNOWN_ENTITY",
            entityId: "entity-1",
            metadata: { nested: { ok: true }, tags: ["future"] },
            createdAt: "2026-08-23T00:00:00.000Z",
            actor: null,
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      }),
    );
    setViewer("MEMBER");

    render(<ActivityFeed />);

    expect(await screen.findByText("Some Future Action")).toBeInTheDocument();
    expect(screen.getByText(/System/)).toBeInTheDocument();
    expect(screen.getByText("UNKNOWN_ENTITY")).toBeInTheDocument();
    expect(screen.getByText('{"ok":true}')).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /View Target/i })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the current feed and sends no request for an invalid date draft", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      }),
    );
    setViewer("ADMIN");

    render(<ActivityFeed />);
    await screen.findByText("No activities found");

    expect(screen.queryByRole("button", { name: "Reset filters" })).not.toBeInTheDocument();

    const todayKey = formatActivityLocalDateKey(new Date());
    chooseCalendarDay("From", todayKey);
    chooseCalendarTime("From", "hour", "23");
    chooseCalendarTime("From", "minute", "59");
    chooseCalendarDay("To", todayKey);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(screen.getByText("From must be earlier than or equal to To.")).toBeInTheDocument();
    expect(screen.getByText("No activities found")).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it("shows the loading skeleton while the initial request is pending", async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    vi.spyOn(globalThis, "fetch").mockReturnValueOnce(pending);
    setViewer("SUPER_ADMIN");

    render(<ActivityFeed />);

    expect(screen.getByRole("status", { name: "Loading Activity..." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Activity Feed" })).toBeInTheDocument();

    resolveFetch?.(
      jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
    );
    expect(await screen.findByText("No activities found")).toBeInTheDocument();
  });

  it("paginates with the existing page/limit contract", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = new URL(String(input));
      const page = Number(url.searchParams.get("page") ?? "1");
      const record =
        page === 2
          ? makeRecord({ id: "activity-21", action: "REPORT_SUBMITTED", entityType: "REPORT" })
          : makeRecord({ id: "activity-1" });
      return Promise.resolve(
        jsonResponse({
          data: [record],
          meta: { page, limit: 20, total: 35, totalPages: 2 },
        }),
      );
    });
    setViewer("SUPER_ADMIN");

    render(<ActivityFeed />);

    expect(await screen.findByText("Showing 1–20 of 35 records")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Activity pagination" });
    expect(within(nav).getByRole("button", { name: /Previous/i })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: /Next/i })).toBeEnabled();

    fireEvent.click(within(nav).getByRole("button", { name: /Next/i }));

    expect(await screen.findByText("Showing 21–35 of 35 records")).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: /Previous/i })).toBeEnabled();
    expect(within(nav).getByRole("button", { name: /Next/i })).toBeDisabled();
    expect(within(nav).getByText("Page 2 of 2")).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("page=2&limit=20");
  });

  it("applies supported filters, resets to page 1, and distinguishes filtered-empty state", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = new URL(String(input));
      const entityType = url.searchParams.get("entityType");
      if (entityType === "TASK") {
        return Promise.resolve(
          jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
        );
      }
      return Promise.resolve(
        jsonResponse({
          data: [makeRecord()],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }),
      );
    });
    setViewer("ADMIN");

    render(<ActivityFeed />);
    expect(await screen.findByText("Task Submitted")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("combobox", { name: "Entity type" }));
    fireEvent.click(screen.getByRole("option", { name: "TASK" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(await screen.findByText("No matching activities")).toBeInTheDocument();
    expect(screen.getByText(/No activity records match the current filters/)).toBeInTheDocument();
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams.get("entityType")).toBe(
      "TASK",
    );
    const querySection = screen.getByText("Current query").closest("section");
    expect(querySection).not.toBeNull();
    if (querySection) {
      expect(within(querySection).getByText("Entity type")).toBeInTheDocument();
      expect(within(querySection).getByText("TASK")).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));

    expect(await screen.findByText("Task Submitted")).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(new URL(String(fetchMock.mock.calls[2]?.[0])).searchParams.has("entityType")).toBe(
      false,
    );
  });

  it("applies From/To local calendar values through the existing ISO query contract", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(
          jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
        ),
      );
    setViewer("ADMIN");

    render(<ActivityFeed />);
    await screen.findByText("No activities found");

    const now = new Date();
    const todayKey = formatActivityLocalDateKey(now);
    chooseCalendarDay("From", todayKey);
    chooseCalendarTime("From", "hour", "10");
    chooseCalendarTime("From", "minute", "30");
    chooseCalendarDay("To", todayKey);
    chooseCalendarTime("To", "hour", "12");
    chooseCalendarTime("To", "minute", "45");

    // Choosing calendar/time values only edits the draft until Apply.
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const params = new URL(String(fetchMock.mock.calls[1]?.[0])).searchParams;
    expect(params.get("page")).toBe("1");
    expect(params.get("from")).toBe(
      new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 30, 0, 0).toISOString(),
    );
    expect(params.get("to")).toBe(
      new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 45, 0, 0).toISOString(),
    );
    expect(screen.getByRole("button", { name: /^From date: / })).toHaveTextContent(
      formatActivityFilterDate(`${todayKey}T10:30`),
    );
  });

  it("hides the actor filter for MEMBER and keeps it available for ADMIN", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(
          jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }),
        ),
      );
    setViewer("MEMBER");

    const { unmount } = render(<ActivityFeed />);
    await screen.findByText("No activities found");
    expect(screen.queryByLabelText("Actor Reference")).not.toBeInTheDocument();
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain("actorId");

    unmount();
    setViewer("ADMIN");
    render(<ActivityFeed />);
    await screen.findByText("No activities found");
    const actorInput = screen.getByLabelText("Actor Reference");
    fireEvent.change(actorInput, { target: { value: "usr_public_priya" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(new URL(String(fetchMock.mock.calls[2]?.[0])).searchParams.get("actorId")).toBe(
      "usr_public_priya",
    );
  });

  it("renders an error state and retries the request", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(errorResponse())
      .mockResolvedValueOnce(
        jsonResponse({
          data: [makeRecord()],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }),
      );
    setViewer("SUPER_ADMIN");

    render(<ActivityFeed />);

    expect(await screen.findByText("Unable to load activity")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Task Submitted")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("groups records by day, shows authorized target links only, and preserves long metadata", async () => {
    const longValue = "A very long metadata detail ".repeat(8).trim();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({
        data: [
          makeRecord({
            id: "activity-1",
            action: "TASK_SUBMITTED",
            entityType: "TASK",
            entityId: "task-1",
            metadata: { detail: longValue },
            createdAt: "2026-12-16T10:42:00.000Z",
          }),
          makeRecord({
            id: "activity-2",
            action: "PROFILE_UPDATED",
            entityType: "USER",
            entityId: "user-7",
            metadata: null,
            createdAt: "2026-12-15T09:15:00.000Z",
            actor: { id: "user-7", name: "Rafiq Hasan" },
          }),
        ],
        meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
      }),
    );
    setViewer("ADMIN");

    render(<ActivityFeed />);

    expect(await screen.findByText("Task Submitted")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: formatActivityGroupDate(getActivityDateKey("2026-12-16T10:42:00.000Z")),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: formatActivityGroupDate(getActivityDateKey("2026-12-15T09:15:00.000Z")),
      }),
    ).toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: /View Target/i });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/tasks/task-1");
    expect(screen.getByText(longValue)).toBeInTheDocument();
    expect(screen.getByText("Rafiq Hasan")).toBeInTheDocument();
  });
});
