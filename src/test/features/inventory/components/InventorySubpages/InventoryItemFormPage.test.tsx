import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  InventoryItemCreate,
  InventoryItemEdit,
} from "@/features/inventory/components/InventorySubpages/InventoryItemFormPage";
import { installInventoryServer } from "./inventory-subpages-test-helpers";
import { openGlideSelect, selectGlideOption } from "@/test/support/ui/glide-select";

const replaceMock = vi.fn();
const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
}));

beforeEach(() => {
  replaceMock.mockReset();
  pushMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const fillRequiredCreateFields = async () => {
  fireEvent.change(screen.getByLabelText(/Item Name/), {
    target: { value: "Dell UltraSharp 27 Monitor" },
  });
  fireEvent.change(screen.getByLabelText(/SKU Code/), {
    target: { value: "IT-MON-2701" },
  });
  const teamButton = await screen.findByRole("button", { name: /Operations Team/ });
  fireEvent.click(teamButton);
};

describe("InventoryItemCreate", () => {
  it("renders the icon-led heading, breadcrumb and field groups with optional fields preserved", async () => {
    installInventoryServer();
    render(<InventoryItemCreate />);

    expect(screen.getByRole("heading", { level: 1, name: "New Item" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Inventory" })).toHaveAttribute(
      "href",
      "/inventory",
    );
    expect(within(breadcrumb).getByText("New Item")).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Back to Inventory" })).toHaveAttribute(
      "href",
      "/inventory",
    );

    expect(screen.getByRole("heading", { name: "Team Ownership *" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "General Information" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Stock & Classification" })).toBeInTheDocument();

    expect(screen.getByLabelText(/Item Name/)).toBeRequired();
    expect(screen.getByLabelText(/SKU Code/)).toBeRequired();
    expect(screen.getByLabelText("Description")).not.toBeRequired();
    expect(screen.getByLabelText("Category")).not.toBeRequired();
    expect(screen.getByLabelText("Low Stock Alert Threshold")).not.toBeRequired();
    expect(screen.getByLabelText("Opening Quantity")).not.toBeRequired();
    expect(screen.getByLabelText("Opening Quantity")).toHaveAttribute("inputmode", "numeric");

    const teamButton = await screen.findByRole("button", { name: /Operations Team/ });
    fireEvent.click(teamButton);
    expect(screen.getByText("Selected owning Team")).toBeInTheDocument();
    expect(screen.getByText("Operations Team")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Change Team" }));
    expect(await screen.findByRole("button", { name: /Operations Team/ })).toBeInTheDocument();

    const categorySelect = screen.getByLabelText("Category");
    const categoryListbox = openGlideSelect(categorySelect);
    expect(
      within(categoryListbox).getByRole("option", { name: "No Category" }),
    ).toBeInTheDocument();
    expect(
      within(categoryListbox).getByRole("option", { name: "IT Equipment" }),
    ).toBeInTheDocument();
    expect(
      within(categoryListbox).getByRole("option", { name: "Legacy Assets (inactive)" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("validates optional numeric fields and submits the unchanged create payload once", async () => {
    const state = installInventoryServer();
    render(<InventoryItemCreate />);
    await fillRequiredCreateFields();

    expect(screen.getByRole("button", { name: "Create Item" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Opening Quantity"), {
      target: { value: "-1" },
    });
    fireEvent.change(screen.getByLabelText("Low Stock Alert Threshold"), {
      target: { value: "-3" },
    });
    expect(screen.getByText("Opening quantity must be 0 or greater.")).toBeInTheDocument();
    expect(screen.getByText("Low stock threshold must be 0 or greater.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Item" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Opening Quantity"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Low Stock Alert Threshold"), {
      target: { value: "2" },
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "27-inch 4K monitor" },
    });
    selectGlideOption(screen.getByLabelText("Category"), "IT Equipment");
    fireEvent.click(screen.getByLabelText(/Returnable Item/));

    const deferred = (() => {
      let resolve!: () => void;
      const promise = new Promise<void>((resolvePromise) => {
        resolve = resolvePromise;
      });
      return { promise, resolve };
    })();
    state.gate = deferred.promise;

    fireEvent.click(screen.getByRole("button", { name: "Create Item" }));
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Saving..." }));
    deferred.resolve();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/inventory/items/item-created-4");
    });
    const createRequests = state.requests.filter(
      (request) => request.method === "POST" && request.path.endsWith("/inventory/items"),
    );
    expect(createRequests).toHaveLength(1);
    expect(createRequests[0]?.body).toEqual({
      teamId: "team-1",
      sku: "IT-MON-2701",
      name: "Dell UltraSharp 27 Monitor",
      isReturnable: true,
      categoryId: "cat-1",
      description: "27-inch 4K monitor",
      openingQuantity: 5,
      lowStockThreshold: 2,
    });
  });

  it("keeps optional values optional and displays create failure feedback", async () => {
    const state = installInventoryServer({ fail: { createItem: true } });
    render(<InventoryItemCreate />);
    await fillRequiredCreateFields();
    fireEvent.click(screen.getByRole("button", { name: "Create Item" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to create Inventory item.");
    expect(replaceMock).not.toHaveBeenCalled();
    const createRequests = state.requests.filter(
      (request) => request.method === "POST" && request.path.endsWith("/inventory/items"),
    );
    expect(createRequests[0]?.body).toEqual({
      teamId: "team-1",
      sku: "IT-MON-2701",
      name: "Dell UltraSharp 27 Monitor",
      isReturnable: false,
      lowStockThreshold: null,
    });
  });
});

describe("InventoryItemEdit", () => {
  it("loads the item with Team, SKU and quantity read-only and submits only changed fields", async () => {
    const state = installInventoryServer();
    render(<InventoryItemEdit itemId="item-laptop" />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByLabelText(/Item Name/)).toHaveValue("Dell Latitude 5440 Laptop");
    expect(screen.getByLabelText("SKU")).toHaveValue("IT-LAP-1001");
    expect(screen.getByLabelText("SKU")).toBeDisabled();
    expect(screen.getByLabelText("Owning Team")).toHaveValue("Operations Team");
    expect(screen.getByLabelText("Owning Team")).toBeDisabled();
    expect(screen.getByLabelText("Current Available Quantity")).toHaveValue("14");
    expect(screen.getByLabelText("Current Available Quantity")).toBeDisabled();
    expect(screen.getByLabelText("Low Stock Alert Threshold")).toHaveValue("5");
    expect(screen.getByLabelText(/Returnable Item/)).toBeChecked();
    expect(screen.getByLabelText("Active Status")).toBeChecked();
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/inventory/items/item-laptop",
    );
    expect(screen.queryByLabelText("Opening Quantity")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Item Name/), {
      target: { value: "Dell Latitude 5441 Laptop" },
    });
    fireEvent.change(screen.getByLabelText("Low Stock Alert Threshold"), {
      target: { value: "" },
    });
    const editCategoryTrigger = screen.getByLabelText("Category");
    await waitFor(() => expect(editCategoryTrigger).toBeEnabled());
    selectGlideOption(editCategoryTrigger, "No Category");
    fireEvent.click(screen.getByLabelText("Active Status"));
    fireEvent.click(screen.getByRole("button", { name: "Save Item" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/inventory/items/item-laptop");
    });
    const patchRequests = state.requests.filter(
      (request) =>
        request.method === "PATCH" && request.path.endsWith("/inventory/items/item-laptop"),
    );
    expect(patchRequests).toHaveLength(1);
    expect(patchRequests[0]?.body).toEqual({
      name: "Dell Latitude 5441 Laptop",
      categoryId: null,
      lowStockThreshold: null,
      isActive: false,
    });
  });

  it("recovers from an item load failure and shows update errors", async () => {
    const state = installInventoryServer({ missing: { item: true } });
    render(<InventoryItemEdit itemId="item-laptop" />);

    expect(await screen.findByText("Inventory item unavailable.")).toBeInTheDocument();
    state.missing.item = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" }),
    ).toBeInTheDocument();

    state.fail.updateItem = true;
    fireEvent.change(screen.getByLabelText(/Item Name/), {
      target: { value: "Renamed Laptop" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Item" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to update Inventory item.");
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
