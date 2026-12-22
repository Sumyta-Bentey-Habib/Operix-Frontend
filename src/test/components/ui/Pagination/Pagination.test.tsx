import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Pagination, buildPageItems } from "@/components/ui/Pagination";
import { selectGlideOption } from "@/test/support/ui/glide-select";

describe("buildPageItems", () => {
  it("returns no pages for an empty result and all pages for small totals", () => {
    expect(buildPageItems(1, 0)).toEqual([]);
    expect(buildPageItems(4, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageItems(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("uses a compact window with ellipses for large totals", () => {
    expect(buildPageItems(1, 12)).toEqual([1, 2, 3, 4, 5, "ellipsis", 12]);
    expect(buildPageItems(6, 12)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 12]);
    expect(buildPageItems(12, 12)).toEqual([1, "ellipsis", 8, 9, 10, 11, 12]);
  });
});

describe("Pagination", () => {
  it("keeps the legacy simple summary and controls unchanged", () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        meta={{ page: 1, limit: 4, total: 5, totalPages: 2 }}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText("Showing 1 to 4 of 5 records")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("renders a task-style range summary, numbered pages and page size control", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(
      <Pagination
        meta={{ page: 6, limit: 10, total: 120, totalPages: 12 }}
        onPageChange={onPageChange}
        itemLabel="tasks"
        showPageNumbers
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
        onPageSizeChange={onPageSizeChange}
        pageSizeLabel="Tasks per page"
      />,
    );

    expect(screen.getByText("Showing 51–60 of 120 tasks")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Page 6" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("button", { name: "Page 1" })).toBeInTheDocument();
    expect(within(nav).queryByRole("button", { name: "Page 3" })).not.toBeInTheDocument();
    expect(within(nav).getAllByText("…")).toHaveLength(2);

    fireEvent.click(within(nav).getByRole("button", { name: "Page 5" }));
    fireEvent.click(within(nav).getByRole("button", { name: "Previous page" }));
    fireEvent.click(within(nav).getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 5);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 5);
    expect(onPageChange).toHaveBeenNthCalledWith(3, 7);

    selectGlideOption(screen.getByRole("combobox", { name: "Tasks per page" }), "50");
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });

  it("renders disabled boundaries and no numbered pages for an empty result", () => {
    render(
      <Pagination
        meta={{ page: 1, limit: 10, total: 0, totalPages: 0 }}
        onPageChange={vi.fn()}
        itemLabel="tasks"
        showPageNumbers
      />,
    );

    expect(screen.getByText("Showing 0–0 of 0 tasks")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(within(nav).queryAllByRole("button", { name: /^Page \d+$/ })).toHaveLength(0);
  });

  it("disables all rich-mode controls while loading", () => {
    render(
      <Pagination
        meta={{ page: 2, limit: 10, total: 48, totalPages: 5 }}
        onPageChange={vi.fn()}
        disabled
        itemLabel="tasks"
        showPageNumbers
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
        onPageSizeChange={vi.fn()}
        pageSizeLabel="Tasks per page"
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Page 2" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Tasks per page" })).toBeDisabled();
  });
});
