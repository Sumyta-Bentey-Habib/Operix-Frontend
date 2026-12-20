import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  InventoryCategoryDetails,
  InventoryCategoryList,
} from "@/features/inventory/components/InventorySubpages/InventoryCategoriesPage";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import {
  ADMIN,
  SUPER_ADMIN,
  defaultCategories,
  installInventoryServer,
  makeCategory,
} from "./inventory-subpages-test-helpers";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const renderList = (viewer = SUPER_ADMIN) => {
  useAuthMock.mockReturnValue({ viewer });
  return render(<InventoryCategoryList />);
};

afterEach(() => {
  vi.restoreAllMocks();
  useAuthMock.mockReset();
});

describe("InventoryCategoryList", () => {
  it("renders category records, status, pagination and Super Admin management controls", async () => {
    installInventoryServer();
    renderList(SUPER_ADMIN);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Categories" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Create Category" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Inventory sections" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Categories" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Back to Inventory" })).toHaveAttribute(
      "href",
      "/inventory",
    );

    await screen.findByText("IT Equipment");
    const region = screen.getByRole("region", { name: "Inventory categories" });
    const row = region.querySelector<HTMLElement>('[data-category-row="cat-1"]');
    if (!row) throw new Error("Missing category row.");
    expect(within(row).getByText("IT Equipment")).toBeInTheDocument();
    expect(within(row).getByText("Laptops, monitors and peripherals.")).toBeInTheDocument();
    expect(within(row).getByText("Active")).toBeInTheDocument();
    expect(
      within(row).getByText(formatDisplayDate("2026-11-20T09:00:00.000Z")),
    ).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "View IT Equipment" })).toHaveAttribute(
      "href",
      "/inventory/categories/cat-1",
    );
    expect(within(row).getByRole("button", { name: "Edit IT Equipment" })).toBeInTheDocument();

    const inactiveRow = region.querySelector<HTMLElement>('[data-category-row="cat-4"]');
    if (!inactiveRow) throw new Error("Missing inactive category row.");
    expect(within(inactiveRow).getByText("Inactive")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 1–4 of 4 categories",
    );
  });

  it("lets Admins browse Categories without management controls", async () => {
    installInventoryServer();
    renderList(ADMIN);
    await screen.findByText("IT Equipment");

    expect(screen.queryByRole("button", { name: "Create Category" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Edit / })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /^View / })).toHaveLength(4);
  });

  it("creates a Category, reports failures and refreshes the list", async () => {
    const state = installInventoryServer();
    renderList(SUPER_ADMIN);
    await screen.findByText("IT Equipment");

    fireEvent.click(screen.getByRole("button", { name: "Create Category" }));
    const dialog = await screen.findByRole("dialog", { name: "Create Category" });
    expect(within(dialog).getByRole("button", { name: "Save Category" })).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/Name/), {
      target: { value: "Medical Consumables" },
    });
    fireEvent.change(within(dialog).getByLabelText("Description"), {
      target: { value: "Single-use clinical supplies." },
    });
    state.fail.createCategory = true;
    fireEvent.click(within(dialog).getByRole("button", { name: "Save Category" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Unable to create Category.",
    );
    expect(screen.getByRole("dialog", { name: "Create Category" })).toBeInTheDocument();

    state.fail.createCategory = false;
    fireEvent.click(within(dialog).getByRole("button", { name: "Save Category" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Create Category" })).not.toBeInTheDocument();
    });
    const createRequests = state.requests.filter(
      (request) => request.method === "POST" && request.path.endsWith("/inventory/categories"),
    );
    expect(createRequests).toHaveLength(2);
    expect(createRequests[1]?.body).toEqual({
      name: "Medical Consumables",
      description: "Single-use clinical supplies.",
    });
    expect(await screen.findByText("Medical Consumables")).toBeInTheDocument();
  });

  it("edits a Category with only changed fields and resets the dialog for another record", async () => {
    const state = installInventoryServer();
    renderList(SUPER_ADMIN);
    await screen.findByText("IT Equipment");

    fireEvent.click(screen.getByRole("button", { name: "Edit IT Equipment" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit Category" });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue("IT Equipment");
    expect(within(dialog).getByLabelText("Description")).toHaveValue(
      "Laptops, monitors and peripherals.",
    );
    expect(within(dialog).getByLabelText("Active")).toBeChecked();
    fireEvent.change(within(dialog).getByLabelText(/Name/), {
      target: { value: "IT Hardware" },
    });
    fireEvent.click(within(dialog).getByLabelText("Active"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save Category" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Edit Category" })).not.toBeInTheDocument();
    });
    expect(state.requests.find((request) => request.method === "PATCH")?.body).toEqual({
      name: "IT Hardware",
      isActive: false,
    });

    fireEvent.click(screen.getByRole("button", { name: "Edit Printers & Supplies" }));
    const secondDialog = await screen.findByRole("dialog", { name: "Edit Category" });
    expect(within(secondDialog).getByLabelText(/Name/)).toHaveValue("Printers & Supplies");
    expect(within(secondDialog).getByLabelText("Active")).toBeChecked();
  });

  it("shows loading, empty, error retry and pagination states", async () => {
    let resolveGate!: () => void;
    const gate = new Promise<void>((resolve) => {
      resolveGate = resolve;
    });
    installInventoryServer({ gate });
    const first = renderList(SUPER_ADMIN);
    expect(await screen.findByText("Loading categories...")).toBeInTheDocument();
    resolveGate();
    await screen.findByText("IT Equipment");
    first.unmount();
    vi.restoreAllMocks();

    installInventoryServer({ categories: [] });
    const emptyRender = renderList(SUPER_ADMIN);
    expect(await screen.findByText("No Categories")).toBeInTheDocument();
    expect(screen.getByText("No Inventory Categories are available.")).toBeInTheDocument();
    emptyRender.unmount();
    vi.restoreAllMocks();

    const errorState = installInventoryServer({ fail: { categories: true } });
    const errorRender = renderList(SUPER_ADMIN);
    expect(await screen.findByText("Unable to load Inventory categories.")).toBeInTheDocument();
    errorState.fail.categories = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("IT Equipment")).toBeInTheDocument();
    errorRender.unmount();
    vi.restoreAllMocks();

    const manyCategories = Array.from({ length: 24 }, (_, index) =>
      makeCategory({
        id: `cat-${String(index + 1).padStart(2, "0")}`,
        name: `Category ${String(index + 1).padStart(2, "0")}`,
        description: `Description ${index + 1}`,
      }),
    );
    const pagedState = installInventoryServer({ categories: manyCategories });
    renderList(SUPER_ADMIN);
    expect(await screen.findByText("Category 01")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 1–20 of 24 categories",
    );
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Category 21")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 21–24 of 24 categories",
    );
    expect(
      pagedState.requests.some(
        (request) =>
          request.path.endsWith("/inventory/categories") && request.search.get("page") === "2",
      ),
    ).toBe(true);
  });
});

describe("InventoryCategoryDetails", () => {
  it("renders the category master record and handles unavailable records", async () => {
    installInventoryServer();
    const view = render(<InventoryCategoryDetails categoryId="cat-1" />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "IT Equipment" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(obfuscateId("cat-1", "CAT"))).toBeInTheDocument();
    expect(screen.getByText("Laptops, monitors and peripherals.")).toBeInTheDocument();
    expect(screen.getAllByText("Active").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(formatDisplayDate("2026-11-01T09:00:00.000Z"))).toBeInTheDocument();
    expect(screen.getByText(formatDisplayDate("2026-11-20T09:00:00.000Z"))).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Categories" })).toHaveAttribute(
      "href",
      "/inventory/categories",
    );
    view.unmount();
    vi.restoreAllMocks();

    const state = installInventoryServer({ missing: { category: true } });
    render(<InventoryCategoryDetails categoryId="cat-1" />);
    expect(await screen.findByText("Inventory category unavailable.")).toBeInTheDocument();
    state.missing.category = false;
    state.categories = defaultCategories();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "IT Equipment" }),
    ).toBeInTheDocument();
  });
});
