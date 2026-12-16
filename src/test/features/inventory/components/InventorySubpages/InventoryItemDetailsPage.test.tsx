import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InventoryItemDetails } from "@/features/inventory/components/InventorySubpages/InventoryItemDetailPage";
import { formatDisplayDate } from "@/utils/date";
import { selectGlideOption } from "@/test/support/ui/glide-select";
import {
  ADMIN,
  MEMBER,
  SUPER_ADMIN,
  installInventoryServer,
} from "./inventory-subpages-test-helpers";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const renderDetails = (itemId: string, viewer = SUPER_ADMIN) => {
  useAuthMock.mockReturnValue({ viewer });
  return render(<InventoryItemDetails itemId={itemId} />);
};

afterEach(() => {
  vi.restoreAllMocks();
  useAuthMock.mockReset();
});

describe("InventoryItemDetails", () => {
  it("renders item identity, stock fields and authorized actions without invented metrics", async () => {
    installInventoryServer();
    renderDetails("item-laptop");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const overview = screen.getByRole("region", { name: "Stock Overview" });
    expect(within(overview).getByText("Available Quantity")).toBeInTheDocument();
    expect(within(overview).getByText("14")).toBeInTheDocument();
    expect(within(overview).getByText("Reorder Level")).toBeInTheDocument();
    expect(within(overview).getByText("5")).toBeInTheDocument();
    expect(within(overview).getByText("In Stock")).toBeInTheDocument();
    expect(within(overview).getByText("Returnable")).toBeInTheDocument();

    const information = screen.getByRole("region", { name: "Item Information" });
    expect(within(information).getByText("IT-LAP-1001")).toBeInTheDocument();
    expect(within(information).getByText("Operations Team")).toBeInTheDocument();
    expect(within(information).getByRole("link", { name: "IT Equipment" })).toHaveAttribute(
      "href",
      "/inventory/categories/cat-1",
    );
    expect(within(information).getByText("Active")).toBeInTheDocument();
    expect(within(information).getByText("14-inch business laptop.")).toBeInTheDocument();
    expect(
      within(information).getByText(formatDisplayDate("2026-12-01T09:00:00.000Z")),
    ).toBeInTheDocument();
    expect(
      within(information).getByText(formatDisplayDate("2026-12-02T10:00:00.000Z")),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Back to Inventory" })).toHaveAttribute(
      "href",
      "/inventory",
    );
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/inventory/items/item-laptop/edit",
    );

    const actions = screen.getByRole("complementary", { name: "Stock actions" });
    expect(within(actions).getByRole("button", { name: "Stock In" })).toBeEnabled();
    expect(within(actions).getByRole("button", { name: "Stock Out" })).toBeDisabled();
    expect(within(actions).getByRole("button", { name: "Adjustment" })).toBeEnabled();
    expect(within(actions).getByRole("button", { name: "Assign to Member" })).toBeEnabled();
    expect(
      within(actions).getByText("Returnable items are issued through Assignment, not Stock Out."),
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/Warehouse|Valuation|Serial Tracking|Purchase Order|Procurement/i),
    ).not.toBeInTheDocument();
  });

  it("validates Stock In and submits the existing payload once", async () => {
    const state = installInventoryServer();
    renderDetails("item-laptop");
    await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" });

    fireEvent.click(screen.getByRole("button", { name: "Stock In" }));
    const dialog = await screen.findByRole("dialog", { name: "Stock In" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Quantity must be at least 1.");
    expect(state.requests.filter((request) => request.path.endsWith("/stock-in"))).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText("Quantity"), { target: { value: "5" } });
    fireEvent.change(within(dialog).getByLabelText("Note"), {
      target: { value: "Restock delivery" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Stock In" })).not.toBeInTheDocument();
    });
    const stockInRequests = state.requests.filter((request) =>
      request.path.endsWith("/inventory/items/item-laptop/stock-in"),
    );
    expect(stockInRequests).toHaveLength(1);
    expect(stockInRequests[0]?.method).toBe("POST");
    expect(stockInRequests[0]?.body).toEqual({ quantity: 5, note: "Restock delivery" });
    const overview = screen.getByRole("region", { name: "Stock Overview" });
    expect(within(overview).getByText("19")).toBeInTheDocument();
  });

  it("wires Stock Out, Adjustment and Assign to Member with validation and allowed payloads", async () => {
    const state = installInventoryServer();
    renderDetails("item-toner");
    await screen.findByRole("heading", { level: 1, name: "HP 58A Toner Cartridge" });

    const actions = screen.getByRole("complementary", { name: "Stock actions" });
    expect(within(actions).getByRole("button", { name: "Stock Out" })).toBeEnabled();
    expect(within(actions).getByRole("button", { name: "Assign to Member" })).toBeDisabled();

    fireEvent.click(within(actions).getByRole("button", { name: "Stock Out" }));
    const stockOutDialog = await screen.findByRole("dialog", { name: "Stock Out" });
    fireEvent.change(within(stockOutDialog).getByLabelText("Quantity"), {
      target: { value: "2" },
    });
    fireEvent.change(within(stockOutDialog).getByLabelText("Reason"), {
      target: { value: "Office request" },
    });
    const stockOutMember = within(stockOutDialog).getByLabelText("Member (optional)");
    await waitFor(() => expect(stockOutMember).toBeEnabled());
    selectGlideOption(stockOutMember, "Tanvir Ahmed (EMP-003)");
    fireEvent.click(within(stockOutDialog).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Stock Out" })).not.toBeInTheDocument();
    });
    expect(state.requests.find((request) => request.path.endsWith("/stock-out"))?.body).toEqual({
      quantity: 2,
      reason: "Office request",
      memberId: "member-2",
    });
    expect(
      within(screen.getByRole("region", { name: "Stock Overview" })).getByText("6"),
    ).toBeInTheDocument();

    fireEvent.click(
      within(screen.getByRole("complementary", { name: "Stock actions" })).getByRole("button", {
        name: "Adjustment",
      }),
    );
    const adjustmentDialog = await screen.findByRole("dialog", {
      name: "Inventory Adjustment",
    });
    fireEvent.change(within(adjustmentDialog).getByLabelText("Quantity"), {
      target: { value: "1" },
    });
    selectGlideOption(within(adjustmentDialog).getByLabelText("Direction"), "Decrease");
    fireEvent.click(within(adjustmentDialog).getByRole("button", { name: "Save" }));
    expect(within(adjustmentDialog).getByRole("alert")).toHaveTextContent("Reason is required.");
    fireEvent.change(within(adjustmentDialog).getByLabelText("Reason"), {
      target: { value: "Damage write-off" },
    });
    fireEvent.click(within(adjustmentDialog).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Inventory Adjustment" }),
      ).not.toBeInTheDocument();
    });
    expect(state.requests.find((request) => request.path.endsWith("/adjustments"))?.body).toEqual({
      direction: "DECREASE",
      quantity: 1,
      reason: "Damage write-off",
    });
  });

  it("validates Assign to Member and refreshes item stock after assignment", async () => {
    const state = installInventoryServer();
    renderDetails("item-laptop");
    await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" });
    fireEvent.click(
      within(screen.getByRole("complementary", { name: "Stock actions" })).getByRole("button", {
        name: "Assign to Member",
      }),
    );
    const assignDialog = await screen.findByRole("dialog", { name: "Assign Inventory" });
    fireEvent.click(within(assignDialog).getByRole("button", { name: "Save" }));
    expect(within(assignDialog).getByRole("alert")).toHaveTextContent(
      "Quantity must be at least 1.",
    );
    fireEvent.change(within(assignDialog).getByLabelText("Quantity"), {
      target: { value: "2" },
    });
    fireEvent.click(within(assignDialog).getByRole("button", { name: "Save" }));
    expect(within(assignDialog).getByRole("alert")).toHaveTextContent("Select a Member.");
    const assignMember = within(assignDialog).getByLabelText("Member");
    await waitFor(() => expect(assignMember).toBeEnabled());
    selectGlideOption(assignMember, "Tanvir Ahmed (EMP-003)");
    fireEvent.change(within(assignDialog).getByLabelText("Note"), {
      target: { value: "Handover" },
    });
    fireEvent.click(within(assignDialog).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Assign Inventory" })).not.toBeInTheDocument();
    });
    expect(
      state.requests.find((request) =>
        request.path.endsWith("/inventory/items/item-laptop/assignments"),
      )?.body,
    ).toEqual({ memberId: "member-2", quantity: 2, note: "Handover" });
    await waitFor(() => {
      expect(
        within(screen.getByRole("region", { name: "Stock Overview" })).getByText("12"),
      ).toBeInTheDocument();
    });
  });

  it("recovers from an unavailable item and from a failed mutation without closing the dialog", async () => {
    const state = installInventoryServer({ missing: { item: true } });
    renderDetails("item-laptop");
    expect(await screen.findByText("Inventory item unavailable.")).toBeInTheDocument();
    state.missing.item = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" }),
    ).toBeInTheDocument();

    state.fail.stockIn = true;
    fireEvent.click(screen.getByRole("button", { name: "Stock In" }));
    const dialog = await screen.findByRole("dialog", { name: "Stock In" });
    fireEvent.change(within(dialog).getByLabelText("Quantity"), { target: { value: "1" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Unable to stock in.");
    expect(screen.getByRole("dialog", { name: "Stock In" })).toBeInTheDocument();
  });

  it("keeps stock actions disabled and hides Edit for non-managers", async () => {
    installInventoryServer();
    renderDetails("item-laptop", MEMBER);
    await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" });
    expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    const actions = screen.getByRole("complementary", { name: "Stock actions" });
    for (const name of ["Stock In", "Stock Out", "Adjustment", "Assign to Member"]) {
      expect(within(actions).getByRole("button", { name })).toBeDisabled();
    }
  });

  it("shows the disabled stock action state for inactive items and read-only Admin edit access", async () => {
    installInventoryServer();
    renderDetails("item-retired", ADMIN);
    await screen.findByRole("heading", { level: 1, name: "Retired CRT Monitor" });
    const actions = screen.getByRole("complementary", { name: "Stock actions" });
    expect(within(actions).getByRole("button", { name: "Stock In" })).toBeDisabled();
    expect(within(actions).getByRole("button", { name: "Stock Out" })).toBeDisabled();
    expect(within(actions).getByRole("button", { name: "Adjustment" })).toBeDisabled();
    expect(within(actions).getByRole("button", { name: "Assign to Member" })).toBeDisabled();
    expect(
      within(actions).getByText(
        "Inactive items can be edited or reactivated, but stock actions are disabled.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit" })).toBeInTheDocument();
  });
});
