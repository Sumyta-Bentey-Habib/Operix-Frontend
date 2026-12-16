import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TodoModal } from "@/features/todos/components/TodoModal/TodoModal";
import type { TodoItem } from "@/features/todos/types/todo.types";
import { selectGlideOption } from "@/test/support/ui/glide-select";

describe("TodoModal", () => {
  const mockOnClose = vi.fn();
  const mockOnSubmit = vi.fn();

  const mockTodo: TodoItem = {
    id: "todo-test-1",
    title: "Test Existing Title",
    description: "Test Existing Description",
    completed: false,
    priority: "HIGH",
    category: "SECURITY",
    dueDate: "2026-09-15",
    tags: ["audit", "compliance"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
    isOverdue: false,
  };

  it("renders create mode when no initialData is provided", () => {
    render(<TodoModal isOpen={true} onClose={mockOnClose} onSubmit={mockOnSubmit} />);

    expect(screen.getByText("Create Admin Task")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Task" })).toBeDisabled();

    // Type title and submit
    fireEvent.change(screen.getByPlaceholderText("e.g. Verify Q3 compliance reports"), {
      target: { value: "Brand New Audit Task" },
    });

    const submitBtn = screen.getByRole("button", { name: "Create Task" });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    expect(mockOnSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Brand New Audit Task",
        priority: "MEDIUM",
        category: "GENERAL",
      }),
    );
  });

  it("renders edit mode with initial data pre-filled", () => {
    render(
      <TodoModal
        isOpen={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        initialData={mockTodo}
      />,
    );

    expect(screen.getByText("Edit Admin Task")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Test Existing Title")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Test Existing Description")).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue("Test Existing Title"), {
      target: { value: "Updated Title Value" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(mockOnSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Updated Title Value",
        priority: "HIGH",
        category: "SECURITY",
      }),
    );
  });

  it("selects priority and category through GlideSelect without closing the modal", () => {
    const onSubmit = vi.fn();
    render(<TodoModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />);

    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("select")).toBeNull();
    fireEvent.change(screen.getByPlaceholderText("e.g. Verify Q3 compliance reports"), {
      target: { value: "Dispense audit" },
    });

    selectGlideOption(screen.getByRole("combobox", { name: "Priority" }), "High");
    selectGlideOption(screen.getByRole("combobox", { name: "Category" }), "Security");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create Task" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Dispense audit", priority: "HIGH", category: "SECURITY" }),
    );
  });

  it("closes an open GlideSelect on Escape without closing the parent modal", () => {
    render(<TodoModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />);

    const trigger = screen.getByRole("combobox", { name: "Priority" });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole("listbox", { name: "Priority" })).toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
