import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTasks } from "@/features/tasks/hooks/use-tasks";
import {
  DEFAULT_TASK_FILTERS,
  type Task,
  type TaskFilterState,
  type TaskListQuery,
} from "@/features/tasks/types/task.types";
import type { PaginationMeta } from "@/types/pagination";
import type { OperixViewer } from "@/types/auth";

const mockList = vi.fn();
vi.mock("@/features/tasks/api/task.api", () => ({
  taskApi: {
    list: (query: TaskListQuery, options?: { signal?: AbortSignal }) => mockList(query, options),
  },
}));

const viewer: OperixViewer = {
  userId: "member-1",
  role: "MEMBER",
  status: "ACTIVE",
  scope: { type: "MEMBER", teamId: "team-1" },
};

const meta = (page: number, overrides: Partial<PaginationMeta> = {}): PaginationMeta => ({
  page,
  limit: 10,
  total: 1,
  totalPages: 1,
  ...overrides,
});

const task = (referenceCode: string): Task =>
  ({
    id: referenceCode,
    referenceCode,
    title: referenceCode,
    priority: "MEDIUM",
    status: "PENDING",
    completionMode: "DIRECT",
    categoryId: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    isOverdue: false,
  }) as Task;

const Harness = ({ filters }: { filters?: TaskFilterState }) => {
  const {
    tasks,
    meta: pageMeta,
    page,
    limit,
    view,
    setPage,
    setLimit,
    applyFilters,
  } = useTasks(viewer);

  return (
    <div>
      <span data-testid="page">{page}</span>
      <span data-testid="limit">{limit}</span>
      <span data-testid="total">{pageMeta.total}</span>
      <span data-testid="view">{view}</span>
      <span data-testid="codes">{tasks.map((item) => item.referenceCode).join(",")}</span>
      <button type="button" onClick={() => setPage(3)}>
        go page 3
      </button>
      <button type="button" onClick={() => setLimit(20)}>
        show 20
      </button>
      <button type="button" onClick={() => setLimit(50)}>
        show 50
      </button>
      <button
        type="button"
        onClick={() => applyFilters(filters ?? { ...DEFAULT_TASK_FILTERS, view: "AVAILABLE" })}
      >
        apply filters
      </button>
    </div>
  );
};

afterEach(() => {
  mockList.mockReset();
});

describe("useTasks view state", () => {
  it("requests the default first page of ten Tasks", async () => {
    mockList.mockResolvedValue({ data: [task("TASK-A")], meta: meta(1) });

    render(<Harness />);

    await waitFor(() => {
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-A");
    });
    expect(screen.getByTestId("limit")).toHaveTextContent("10");
    expect(mockList).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 10 }),
      expect.anything(),
    );
  });

  it("resets to page 1 when the page size changes", async () => {
    mockList.mockResolvedValue({
      data: [task("TASK-A")],
      meta: meta(1, { total: 48, totalPages: 5 }),
    });

    render(<Harness />);
    await waitFor(() => {
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-A");
    });

    fireEvent.click(screen.getByRole("button", { name: "go page 3" }));
    await waitFor(() => {
      expect(screen.getByTestId("page")).toHaveTextContent("3");
    });

    fireEvent.click(screen.getByRole("button", { name: "show 20" }));
    await waitFor(() => {
      expect(screen.getByTestId("page")).toHaveTextContent("1");
      expect(screen.getByTestId("limit")).toHaveTextContent("20");
      expect(mockList).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 20 }),
        expect.anything(),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "show 50" }));
    await waitFor(() => {
      expect(screen.getByTestId("limit")).toHaveTextContent("50");
      expect(mockList).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 50 }),
        expect.anything(),
      );
    });
  });

  it("moves to the last valid page when the result set shrinks", async () => {
    mockList.mockImplementation((query: TaskListQuery) => {
      if (query.page === 1) {
        return Promise.resolve({
          data: [task("TASK-P1")],
          meta: meta(1, { total: 12, totalPages: 2 }),
        });
      }
      if (query.page === 3) {
        return Promise.resolve({
          data: [],
          meta: meta(3, { total: 12, totalPages: 2 }),
        });
      }
      return Promise.resolve({
        data: [task("TASK-P2")],
        meta: meta(2, { total: 12, totalPages: 2 }),
      });
    });

    render(<Harness />);
    await waitFor(() => {
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-P1");
    });

    fireEvent.click(screen.getByRole("button", { name: "go page 3" }));

    await waitFor(() => {
      expect(screen.getByTestId("page")).toHaveTextContent("2");
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-P2");
    });
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, limit: 10 }),
      expect.anything(),
    );
  });

  it("returns to page 1 when the current page becomes empty", async () => {
    mockList.mockImplementation((query: TaskListQuery) => {
      if (query.page === 3) {
        return Promise.resolve({
          data: [],
          meta: meta(3, { total: 0, totalPages: 0 }),
        });
      }
      return Promise.resolve({
        data: query.page === 1 ? [task("TASK-P1")] : [],
        meta: meta(1, { total: 0, totalPages: 0 }),
      });
    });

    render(<Harness />);
    await waitFor(() => {
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-P1");
    });

    fireEvent.click(screen.getByRole("button", { name: "go page 3" }));

    await waitFor(() => {
      expect(screen.getByTestId("page")).toHaveTextContent("1");
    });
    await waitFor(() => {
      expect(mockList).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 10 }),
        expect.anything(),
      );
    });
  });

  it("resets to page 1 and maps the new view query when filters are applied", async () => {
    mockList.mockResolvedValue({ data: [task("TASK-A")], meta: meta(1) });

    render(<Harness />);

    await waitFor(() => {
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-A");
    });

    fireEvent.click(screen.getByRole("button", { name: "go page 3" }));

    await waitFor(() => {
      expect(screen.getByTestId("page")).toHaveTextContent("3");
      expect(mockList).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 3 }),
        expect.anything(),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "apply filters" }));

    await waitFor(() => {
      expect(screen.getByTestId("page")).toHaveTextContent("1");
    });
    expect(screen.getByTestId("view")).toHaveTextContent("AVAILABLE");
    expect(mockList).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        claimable: true,
        status: "PENDING",
      }),
      expect.anything(),
    );
  });

  it("discards a superseded response from the previous view", async () => {
    let resolveFirst: ((value: unknown) => void) | undefined;
    let resolveSecond: ((value: unknown) => void) | undefined;

    mockList
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve;
          }),
      );

    render(<Harness />);

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole("button", { name: "apply filters" }));

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(2);
    });

    // Resolve the stale My Tasks request last: it must not paint the new view.
    resolveSecond?.({ data: [task("TASK-NEW")], meta: meta(1) });
    resolveFirst?.({ data: [task("TASK-STALE")], meta: meta(1) });

    await waitFor(() => {
      expect(screen.getByTestId("codes")).toHaveTextContent("TASK-NEW");
    });
    expect(screen.getByTestId("codes")).not.toHaveTextContent("TASK-STALE");
  });
});
