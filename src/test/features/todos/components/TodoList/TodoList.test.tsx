import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TodoList } from "@/features/todos/components/TodoList/TodoList";
import type { TodoItem, TodoStats } from "@/features/todos/types/todo.types";
import type { OperixViewer } from "@/types/auth";
import { openGlideSelect, selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  todoApi: {
    list: vi.fn(),
    summary: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    complete: vi.fn(),
    reopen: vi.fn(),
    delete: vi.fn(),
    clearCompleted: vi.fn(),
  },
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/todos/api/todo.api", () => ({
  todoApi: mocks.todoApi,
}));

describe("TodoList", () => {
  const adminViewer: OperixViewer = {
    userId: "admin-list-test",
    role: "ADMIN",
    status: "ACTIVE",
    scope: { type: "ADMIN", teamIds: ["team-1"] },
  };

  const memberViewer: OperixViewer = {
    userId: "member-list-test",
    role: "MEMBER",
    status: "ACTIVE",
    scope: { type: "MEMBER", teamId: "team-1" },
  };

  const sampleTodo: TodoItem = {
    id: "todo-1",
    title: "Initial Todo Item",
    description: "Some details",
    priority: "MEDIUM",
    category: "OPERATIONS",
    dueDate: "2026-09-20",
    tags: ["ops"],
    completed: false,
    completedAt: null,
    isOverdue: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    updatedAt: "2026-09-01T00:00:00.000Z",
  };

  const sampleStats: TodoStats = {
    total: 1,
    active: 1,
    completed: 0,
    urgent: 0,
    overdue: 0,
    completionRate: 0,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ viewer: adminViewer, isLoading: false });
    mocks.todoApi.list.mockResolvedValue({
      data: [sampleTodo],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.todoApi.summary.mockResolvedValue(sampleStats);
    mocks.todoApi.create.mockResolvedValue(sampleTodo);
    mocks.todoApi.update.mockResolvedValue(sampleTodo);
    mocks.todoApi.complete.mockResolvedValue({ ...sampleTodo, completed: true });
    mocks.todoApi.reopen.mockResolvedValue(sampleTodo);
    mocks.todoApi.delete.mockResolvedValue({ id: sampleTodo.id });
    mocks.todoApi.clearCompleted.mockResolvedValue({ deleted: 1 });
  });

  it("shows unauthorized alert for non-admin users", () => {
    mocks.useAuth.mockReturnValue({
      viewer: memberViewer,
      isLoading: false,
    });

    render(<TodoList />);
    expect(
      screen.getByText("Only administrators can access the admin todo list."),
    ).toBeInTheDocument();
    expect(mocks.todoApi.list).not.toHaveBeenCalled();
    expect(mocks.todoApi.summary).not.toHaveBeenCalled();
  });

  it("renders the reference-aligned shell with authoritative summary and only supported affordances", async () => {
    const richStats: TodoStats = {
      total: 15,
      active: 11,
      completed: 4,
      urgent: 5,
      overdue: 2,
      completionRate: 27,
    };
    mocks.todoApi.summary.mockResolvedValue(richStats);

    const { container } = render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Todo List" })).toBeInTheDocument();
      expect(container.querySelector('[data-todo-summary-value="total"]')?.textContent).toBe("15");
    });

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll("[data-todo-summary]")).toHaveLength(4);
    expect(container.querySelector('[data-todo-summary-value="active"]')?.textContent).toBe("11");
    expect(container.querySelector('[data-todo-summary-value="completed"]')?.textContent).toBe("4");
    expect(container.querySelector('[data-todo-summary-value="urgent"]')?.textContent).toBe("5");
    expect(screen.getByText("27% completion rate")).toBeInTheDocument();
    expect(screen.getByText("2 overdue items")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Checklist Progress" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Checklist scope" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Quick Add" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "27% complete" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Task" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Todo" })).not.toBeInTheDocument();

    const unsupportedLabels = [
      "My Tasks",
      "Team Tasks",
      "Calendar View",
      "Board View",
      "List View",
      "All Owners",
      "All Projects",
      "Today's Tasks",
      "Due Today",
      "Completed Today",
      "Carry Forward",
      "Reminders",
      "My Productivity",
    ];
    const visibleText = container.textContent ?? "";
    for (const label of unsupportedLabels) {
      expect(visibleText).not.toContain(label);
    }
  });

  it("renders supported filters, fields, and reset behavior", async () => {
    render(<TodoList />);
    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "In Progress" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Completed" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search todos" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by priority" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by category" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Sort todos" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();

    mocks.todoApi.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    fireEvent.change(screen.getByRole("searchbox", { name: "Search todos" }), {
      target: { value: "zzz" },
    });

    await waitFor(() => {
      expect(screen.getByText("No matching todos")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Reset filters" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));

    await waitFor(() => {
      expect(screen.getByRole("searchbox", { name: "Search todos" })).toHaveValue("");
    });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();
    });
  });

  it("renders compact rows with supported metadata and handles toggle, edit, and delete", async () => {
    render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    const row = document.querySelector('[data-todo-row="todo-1"]') as HTMLElement;
    expect(within(row).getByText("Some details")).toBeInTheDocument();
    expect(within(row).getByText("Medium")).toBeInTheDocument();
    expect(within(row).getByText("Operations")).toBeInTheDocument();
    expect(within(row).getByText("Due 20 Sept 2026")).toBeInTheDocument();
    expect(within(row).getByText("#ops")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("checkbox", { name: "Toggle Initial Todo Item" }));
    });
    await waitFor(() => {
      expect(mocks.todoApi.complete).toHaveBeenCalledWith("todo-1");
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Edit Task: Initial Todo Item" }),
      ).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Edit Task: Initial Todo Item" }));
    expect(screen.getByText("Edit Admin Task")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Initial Todo Item")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Delete Task: Initial Todo Item" }),
      ).not.toBeDisabled();
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete Task: Initial Todo Item" }));
    });
    await waitFor(() => {
      expect(mocks.todoApi.delete).toHaveBeenCalledWith("todo-1");
    });
  });

  it("shows the supported empty state without fake rows and keeps the workspace shell", async () => {
    mocks.todoApi.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    mocks.todoApi.summary.mockResolvedValue({
      total: 0,
      active: 0,
      completed: 0,
      urgent: 0,
      overdue: 0,
      completionRate: 0,
    });

    const { container } = render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText("No tasks found")).toBeInTheDocument();
    });

    expect(container.querySelectorAll("[data-todo-row]")).toHaveLength(0);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Todo list" })).toBeInTheDocument();
    expect(container.querySelector('[data-todo-summary-value="total"]')?.textContent).toBe("0");
    expect(container.querySelector('[data-todo-summary-value="completed"]')?.textContent).toBe("0");
    expect(screen.queryByRole("button", { name: "Reset filters" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear Completed" })).not.toBeInTheDocument();
  });

  it("shows a clear loading state without fake rows", () => {
    mocks.todoApi.list.mockImplementation(() => new Promise(() => undefined));
    mocks.todoApi.summary.mockImplementation(() => new Promise(() => undefined));

    const { container } = render(<TodoList />);

    expect(screen.getByRole("status", { name: "Loading todos" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-todo-row]")).toHaveLength(0);
    expect(container.querySelector('[data-todo-summary="total"]')).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("shows an inline error state with retry when the initial load fails", async () => {
    const failure = new Error("Unable to load todos right now.");
    mocks.todoApi.list.mockRejectedValueOnce(failure);
    mocks.todoApi.summary.mockRejectedValueOnce(failure);

    const { container } = render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText("Failed to load todos")).toBeInTheDocument();
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Unable to load todos right now.")).toBeInTheDocument();
    expect(container.querySelector('[data-todo-summary-value="total"]')?.textContent).toBe("—");
    expect(
      container.querySelector('[data-todo-summary-value="total"]')?.parentElement?.textContent,
    ).toContain("Unavailable");

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });
    expect(container.querySelector('[data-todo-summary-value="total"]')?.textContent).toBe("1");
  });

  it("shows an inline error alert without hiding loaded tasks when a later mutation fails", async () => {
    const { container } = render(<TodoList />);
    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    mocks.todoApi.delete.mockRejectedValueOnce(
      new Error("An error occurred while updating todos."),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Delete Task: Initial Todo Item" }));
    });

    await waitFor(() => {
      expect(screen.getByText("An error occurred while updating todos.")).toBeInTheDocument();
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    expect(container.querySelector('[data-todo-summary-value="total"]')?.textContent).toBe("1");
  });

  it("handles quick task addition with the existing payload", async () => {
    const addedTodo: TodoItem = {
      ...sampleTodo,
      id: "todo-2",
      title: "Review vendor NDA agreements",
    };

    render(<TodoList />);
    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    mocks.todoApi.create.mockResolvedValueOnce(addedTodo);
    mocks.todoApi.list.mockResolvedValueOnce({
      data: [sampleTodo, addedTodo],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });

    const quickInput = screen.getByLabelText("Quick add task title");
    expect(quickInput).toHaveAttribute("placeholder", "Add a task title...");
    fireEvent.change(quickInput, { target: { value: "Review vendor NDA agreements" } });

    const submitBtn = screen.getByRole("button", { name: "Quick Add" });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(mocks.todoApi.create).toHaveBeenCalledWith({
        title: "Review vendor NDA agreements",
        priority: "MEDIUM",
        category: "OPERATIONS",
      });
      expect(screen.getByText("Review vendor NDA agreements")).toBeInTheDocument();
    });
  });

  it("opens the create modal from the Add Task action", async () => {
    render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Add Task" }));

    expect(screen.getByText("Create Admin Task")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Task" })).toBeDisabled();
  });

  it("queries supported status filter tabs and resets to the first page", async () => {
    render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    const completedTab = screen.getByRole("tab", { name: "Completed" });
    await act(async () => {
      fireEvent.click(completedTab);
    });

    expect(completedTab).toHaveAttribute("aria-selected", "true");
    await waitFor(() => {
      expect(mocks.todoApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ status: "COMPLETED", page: 1, limit: 20 }),
        expect.any(Object),
      );
    });
  });

  it("uses backend pagination metadata and requests the selected page", async () => {
    mocks.todoApi.list.mockImplementation(async (query?: { page?: number; limit?: number }) => ({
      data: [sampleTodo],
      meta: {
        page: typeof query?.page === "number" ? query.page : 1,
        limit: 20,
        total: 45,
        totalPages: 3,
      },
    }));

    const { container } = render(<TodoList />);

    await waitFor(() => {
      expect(container.querySelector("[data-todo-pagination]")?.textContent).toContain(
        "Showing 1–20 of 45 tasks",
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    });

    await waitFor(() => {
      expect(mocks.todoApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 20 }),
        expect.any(Object),
      );
    });
    await waitFor(() => {
      expect(container.querySelector("[data-todo-pagination]")?.textContent).toContain(
        "Showing 21–40 of 45 tasks",
      );
    });
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  });

  it("renders clear-completed only when completed tasks exist and uses the supported mutation", async () => {
    mocks.todoApi.summary.mockResolvedValue({ ...sampleStats, completed: 2, total: 3, active: 1 });
    render(<TodoList />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Clear Completed" })).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Clear Completed" }));
    });

    await waitFor(() => {
      expect(mocks.todoApi.clearCompleted).toHaveBeenCalled();
    });
  });

  it("sorts with the custom GlideSelect options, resets to page 1, and keeps no native select", async () => {
    mocks.todoApi.list.mockImplementation(async (query?: { page?: number; limit?: number }) => ({
      data: [sampleTodo],
      meta: {
        page: typeof query?.page === "number" ? query.page : 1,
        limit: 20,
        total: 45,
        totalPages: 3,
      },
    }));

    const { container } = render(<TodoList />);
    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });
    expect(container.querySelector("select")).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    });
    await waitFor(() => {
      expect(mocks.todoApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, sort: "CREATED_AT_DESC" }),
        expect.any(Object),
      );
    });

    const sortTrigger = screen.getByRole("combobox", { name: "Sort todos" });
    expect(sortTrigger).toHaveTextContent("Date Created");
    const sortListbox = openGlideSelect(sortTrigger);
    const sortOptions = within(sortListbox).getAllByRole("option");
    expect(sortOptions.map((option) => option.getAttribute("aria-label"))).toEqual([
      "Date Created",
      "Due Date",
      "Priority",
      "Title",
    ]);
    expect(sortOptions.map((option) => option.getAttribute("data-value"))).toEqual([
      "createdAt",
      "dueDate",
      "priority",
      "title",
    ]);

    fireEvent.click(within(sortListbox).getByRole("option", { name: "Priority" }));
    expect(sortTrigger).toHaveTextContent("Priority");

    await waitFor(() => {
      expect(mocks.todoApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 20, sort: "PRIORITY_DESC" }),
        expect.any(Object),
      );
    });

    selectGlideOption(screen.getByRole("combobox", { name: "Filter by priority" }), "Urgent");
    await waitFor(() => {
      expect(mocks.todoApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ priority: "URGENT", page: 1, sort: "PRIORITY_DESC" }),
        expect.any(Object),
      );
    });
  });

  it("uses shell page growth and a flexible bounded workspace on side-by-side desktop", async () => {
    const { container } = render(<TodoList />);
    await waitFor(() => {
      expect(screen.getByText("Initial Todo Item")).toBeInTheDocument();
    });

    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("grow");
    expect(root.className).toContain("@container/todos");

    const shell = document.querySelector("[data-todo-list-shell]") as HTMLElement;
    expect(shell.className).toContain("@min-[1180px]/todos:flex-1");
    expect(shell.className).toContain("@min-[1180px]/todos:[contain:size]");

    const region = screen.getByRole("region", { name: "Todo list" });
    expect(region.className).toContain("overflow-auto");

    const aside = screen.getByRole("complementary", { name: "Todo insights and actions" });
    expect(aside.className).toContain("@min-[1180px]/todos:h-full");

    const progress = screen.getByRole("region", { name: "Checklist Progress" });
    expect(progress.className).toContain("@min-[1180px]/todos:flex-1");
  });
});
