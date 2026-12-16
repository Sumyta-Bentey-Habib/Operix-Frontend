import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { OperixViewer } from "@/types/auth";
import { DEFAULT_TASK_FILTERS } from "@/features/tasks/types/task.types";
import { TaskFilters } from "@/features/tasks/components/TaskFilters/TaskFilters";
import { selectGlideOption } from "@/test/support/ui/glide-select";

vi.mock("@/features/tasks/components/TaskTeamPicker", () => ({
  TaskTeamPicker: () => <div>Team picker</div>,
}));

vi.mock("@/features/tasks/components/TaskAssigneePicker", () => ({
  TaskAssigneePicker: () => <div>Member picker</div>,
}));

const viewer = (role: OperixViewer["role"]): OperixViewer => ({
  userId: `${role.toLowerCase()}-1`,
  role,
  status: "ACTIVE",
  scope:
    role === "SUPER_ADMIN"
      ? { type: "GLOBAL" }
      : role === "ADMIN"
        ? { type: "ADMIN", teamIds: ["team-1"] }
        : { type: "MEMBER", teamId: "team-1" },
});

describe("TaskFilters", () => {
  it("keeps secondary filters and Team selection behind labelled disclosure controls", () => {
    render(
      <TaskFilters
        viewer={viewer("SUPER_ADMIN")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );
    const team = screen.getByRole("button", { name: "Team: All" });
    const filters = screen.getByRole("button", { name: "Filters" });
    expect(screen.queryByRole("combobox", { name: "Priority" })).not.toBeInTheDocument();
    fireEvent.click(filters);
    expect(filters).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox", { name: "Priority" })).toBeVisible();
    fireEvent.click(team);
    expect(team).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Team picker")).toBeVisible();
  });

  it("shows Team and Member filters to SUPER_ADMIN", () => {
    render(
      <TaskFilters
        viewer={viewer("SUPER_ADMIN")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByText("Team filter")).toBeInTheDocument();
    expect(screen.getByText("Assigned Member filter")).toBeInTheDocument();
  });

  it("hides Team filter from ADMIN but keeps assigned Member filter", () => {
    render(
      <TaskFilters
        viewer={viewer("ADMIN")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByText("Team filter")).not.toBeInTheDocument();
    expect(screen.getByText("Assigned Member filter")).toBeInTheDocument();
  });

  it("hides Team and assigned Member filters from MEMBER", () => {
    render(
      <TaskFilters
        viewer={viewer("MEMBER")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByText("Team filter")).not.toBeInTheDocument();
    expect(screen.queryByText("Assigned Member filter")).not.toBeInTheDocument();
  });

  it("applies search only when submitted", async () => {
    const onApply = vi.fn();
    render(
      <TaskFilters
        viewer={viewer("MEMBER")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={onApply}
        onClear={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Reference, title, description"), {
      target: { value: "  report  " },
    });
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(onApply).toHaveBeenCalledWith({
      ...DEFAULT_TASK_FILTERS,
      q: "report",
    });
  });

  it("shows Scope filter to SUPER_ADMIN and hides Team filter when GLOBAL is selected", () => {
    const onApply = vi.fn();
    render(
      <TaskFilters
        viewer={viewer("SUPER_ADMIN")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={onApply}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByText("Team filter")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    const scopeSelect = screen.getByRole("combobox", { name: "Scope" });
    expect(scopeSelect).toHaveTextContent("All scopes");

    // Select Global tasks
    selectGlideOption(scopeSelect, "Global tasks");

    // Team filter should now be hidden
    expect(screen.queryByText("Team filter")).not.toBeInTheDocument();

    // Apply filters
    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(onApply).toHaveBeenCalledWith({
      ...DEFAULT_TASK_FILTERS,
      scope: "GLOBAL",
      teamId: "",
      q: "",
    });
  });

  it("shows the Global Board switcher to MEMBER with Available", () => {
    render(
      <TaskFilters
        viewer={viewer("MEMBER")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByRole("tablist", { name: "Task views" })).toBeInTheDocument();
    const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
    expect(tabs).toEqual(["My Tasks", "Available", "All Global"]);
    expect(screen.getByRole("tab", { name: "My Tasks" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows Available to ADMIN in Stage B2", () => {
    render(
      <TaskFilters
        viewer={viewer("ADMIN")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
    expect(tabs).toEqual(["Accessible Tasks", "My Tasks", "Available", "All Global"]);
    expect(screen.getByRole("tab", { name: "Available" })).toBeInTheDocument();
  });

  it("does not show the switcher to SUPER_ADMIN", () => {
    render(
      <TaskFilters
        viewer={viewer("SUPER_ADMIN")}
        filters={DEFAULT_TASK_FILTERS}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByRole("tablist", { name: "Task views" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("combobox", { name: "Scope" })).toHaveTextContent("All scopes");
  });

  it("clears incompatible filters when switching to Available", () => {
    const onApply = vi.fn();
    render(
      <TaskFilters
        viewer={viewer("MEMBER")}
        filters={{
          ...DEFAULT_TASK_FILTERS,
          status: "COMPLETED",
          teamId: "team-1",
          responsibleUserId: "member-1",
        }}
        onApply={onApply}
        onClear={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Available" }));

    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        view: "AVAILABLE",
        // The server resolves the full Open Claim pool, so the client keeps its
        // scope neutral instead of pinning GLOBAL.
        scope: "ALL",
        status: "ALL",
        teamId: "",
        responsibleUserId: "",
      }),
    );
  });

  it("pins the Status control to Pending in the Available view", () => {
    render(
      <TaskFilters
        viewer={viewer("MEMBER")}
        filters={{ ...DEFAULT_TASK_FILTERS, view: "AVAILABLE" }}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    const status = screen.getByRole("combobox", { name: "Status" });
    expect(status).toBeDisabled();
    expect(status).toHaveTextContent("PENDING");
    expect(screen.getByText("Available tasks are always Pending.")).toBeInTheDocument();
  });

  it("keeps the active view when clearing filters", () => {
    const onClear = vi.fn();
    render(
      <TaskFilters
        viewer={viewer("MEMBER")}
        filters={{ ...DEFAULT_TASK_FILTERS, view: "AVAILABLE" }}
        onApply={vi.fn()}
        onClear={onClear}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("tab", { name: "Available" })).toHaveAttribute("aria-selected", "true");
    const status = screen.getByRole("combobox", { name: "Status" });
    expect(status).toBeDisabled();
    expect(status).toHaveTextContent("PENDING");
  });
});
