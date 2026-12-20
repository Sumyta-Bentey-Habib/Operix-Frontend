import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  InventoryAssignmentDetails,
  InventoryAssignmentList,
} from "@/features/inventory/components/InventorySubpages/InventoryAssignmentsPage";
import { formatDisplayDate } from "@/utils/date";
import { selectGlideOption } from "@/test/support/ui/glide-select";
import {
  ADMIN,
  MEMBER,
  SUPER_ADMIN,
  installInventoryServer,
  makeAssignment,
} from "./inventory-subpages-test-helpers";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const renderList = (viewer = SUPER_ADMIN) => {
  useAuthMock.mockReturnValue({ viewer });
  return render(<InventoryAssignmentList />);
};

const renderDetails = (assignmentId: string, viewer = SUPER_ADMIN) => {
  useAuthMock.mockReturnValue({ viewer });
  return render(<InventoryAssignmentDetails assignmentId={assignmentId} />);
};

afterEach(() => {
  vi.restoreAllMocks();
  useAuthMock.mockReset();
});

describe("InventoryAssignmentList", () => {
  it("renders manager assignment columns, links and supported filters", async () => {
    installInventoryServer();
    renderList(ADMIN);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Assignments" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Assignments" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Back to Inventory" })).toHaveAttribute(
      "href",
      "/inventory",
    );

    expect(screen.getByLabelText("Filter by team ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by member ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by item ID")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by return status" })).toBeInTheDocument();
    expect(screen.getByLabelText("Filter from date")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter to date")).toBeInTheDocument();

    await screen.findByText("HP 58A Toner Cartridge");
    const region = screen.getByRole("region", { name: "Inventory assignments" });
    const row = region.querySelector<HTMLElement>('[data-assignment-row="asg-1"]');
    if (!row) throw new Error("Missing assignment row.");
    expect(within(row).getByText("Dell Latitude 5440 Laptop")).toBeInTheDocument();
    expect(within(row).getByText("IT-LAP-1001")).toBeInTheDocument();
    expect(within(row).getByText("Rafiq Hasan")).toBeInTheDocument();
    expect(within(row).getByText("EMP-001")).toBeInTheDocument();
    expect(within(row).getByText("Outstanding")).toBeInTheDocument();
    expect(
      within(row).getByText(formatDisplayDate("2026-12-10T09:00:00.000Z")),
    ).toBeInTheDocument();
    expect(
      within(row).getByRole("link", { name: "View assignment for Dell Latitude 5440 Laptop" }),
    ).toHaveAttribute("href", "/inventory/assignments/asg-1");
    expect(within(region).getAllByRole("row")).toHaveLength(4);
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 1–3 of 3 assignments",
    );
  });

  it("applies assignment filters with the exact query, validates dates and resets", async () => {
    const state = installInventoryServer();
    renderList(SUPER_ADMIN);
    await screen.findByText("HP 58A Toner Cartridge");

    fireEvent.change(screen.getByLabelText("Filter by team ID"), {
      target: { value: "team-1" },
    });
    fireEvent.change(screen.getByLabelText("Filter by member ID"), {
      target: { value: "usr-member" },
    });
    fireEvent.change(screen.getByLabelText("Filter by item ID"), {
      target: { value: "item-laptop" },
    });
    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter by return status" }),
      "Outstanding",
    );
    const fromValue = "2026-12-01T00:00";
    const toValue = "2026-12-20T00:00";
    fireEvent.change(screen.getByLabelText("Filter from date"), { target: { value: fromValue } });
    fireEvent.change(screen.getByLabelText("Filter to date"), { target: { value: toValue } });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      const last = state.requests
        .filter(
          (request) => request.method === "GET" && request.path.endsWith("/inventory/assignments"),
        )
        .at(-1);
      expect(last).toBeDefined();
      expect(Object.fromEntries(last?.search.entries() ?? [])).toEqual({
        page: "1",
        limit: "20",
        itemId: "item-laptop",
        memberId: "usr-member",
        teamId: "team-1",
        returnStatus: "OUTSTANDING",
        from: new Date(fromValue).toISOString(),
        to: new Date(toValue).toISOString(),
      });
    });

    const requestsAfterApply = state.requests.length;
    fireEvent.change(screen.getByLabelText("Filter from date"), {
      target: { value: "2026-12-21T00:00" },
    });
    fireEvent.change(screen.getByLabelText("Filter to date"), {
      target: { value: "2026-12-01T00:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "From must be earlier than or equal to To.",
    );
    expect(state.requests.length).toBe(requestsAfterApply);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => {
      const last = state.requests
        .filter(
          (request) => request.method === "GET" && request.path.endsWith("/inventory/assignments"),
        )
        .at(-1);
      expect(Object.fromEntries(last?.search.entries() ?? [])).toEqual({
        page: "1",
        limit: "20",
      });
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows only own assignments and member-safe filters for Members", async () => {
    const state = installInventoryServer({ viewerRole: "MEMBER" });
    renderList(MEMBER);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Assignments" }),
    ).toBeInTheDocument();
    await screen.findByText("HP 58A Toner Cartridge");
    expect(screen.getByRole("heading", { name: "My Assignments" })).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Inventory sections" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Filter by team ID")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Filter by member ID")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Filter by item ID")).toBeInTheDocument();
    const region = screen.getByRole("region", { name: "Inventory assignments" });
    expect(region.querySelectorAll("[data-assignment-row]")).toHaveLength(2);
    expect(screen.queryByText("Tanvir Ahmed")).not.toBeInTheDocument();
    const listingRequest = state.requests.find(
      (request) => request.method === "GET" && request.path.endsWith("/inventory/assignments"),
    );
    expect(listingRequest?.search.get("page")).toBe("1");
    expect(listingRequest?.search.get("limit")).toBe("20");
  });

  it("renders loading, empty, error retry and pagination states", async () => {
    let resolveGate!: () => void;
    const gate = new Promise<void>((resolve) => {
      resolveGate = resolve;
    });
    installInventoryServer({ gate });
    const first = renderList(SUPER_ADMIN);
    expect(await screen.findByText("Loading assignments...")).toBeInTheDocument();
    resolveGate();
    await screen.findByText("HP 58A Toner Cartridge");
    first.unmount();
    vi.restoreAllMocks();

    installInventoryServer({ assignments: [] });
    const emptyRender = renderList(SUPER_ADMIN);
    expect(await screen.findByText("No Assignments")).toBeInTheDocument();
    expect(screen.getByText("No Inventory Assignments match this view.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset filters" })).toBeInTheDocument();
    emptyRender.unmount();
    vi.restoreAllMocks();

    const errorState = installInventoryServer({ fail: { assignments: true } });
    const errorRender = renderList(SUPER_ADMIN);
    expect(await screen.findByText("Unable to load Inventory assignments.")).toBeInTheDocument();
    errorState.fail.assignments = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("HP 58A Toner Cartridge")).toBeInTheDocument();
    errorRender.unmount();
    vi.restoreAllMocks();

    const base = Date.UTC(2026, 11, 1, 9, 0, 0);
    const manyAssignments = Array.from({ length: 23 }, (_, index) =>
      makeAssignment({
        id: `asg-${String(index + 1).padStart(2, "0")}`,
        item: {
          id: `item-${index + 1}`,
          sku: `SKU-${index + 1}`,
          name: `Assigned Item ${String(index + 1).padStart(2, "0")}`,
          isReturnable: true,
        },
        assignedAt: new Date(base + index * 3_600_000).toISOString(),
      }),
    );
    installInventoryServer({ assignments: manyAssignments });
    renderList(SUPER_ADMIN);
    expect(await screen.findByText("Assigned Item 23")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 1–20 of 23 assignments",
    );
    expect(
      screen
        .getByRole("region", { name: "Inventory assignments" })
        .querySelectorAll("[data-assignment-row]"),
    ).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Assigned Item 03")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 21–23 of 23 assignments",
    );
  });
});

describe("InventoryAssignmentDetails", () => {
  it("renders custody details and processes a partial return with validation", async () => {
    const state = installInventoryServer();
    renderDetails("asg-1", ADMIN);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const details = screen.getByRole("region", { name: "Assignment Details" });
    expect(within(details).getByText("Rafiq Hasan")).toBeInTheDocument();
    expect(within(details).getByText("Operations Associate")).toBeInTheDocument();
    expect(within(details).getByText("EMP-001")).toBeInTheDocument();
    expect(within(details).getByText("Nadia Karim")).toBeInTheDocument();
    expect(
      within(details).getByRole("link", { name: "Dell Latitude 5440 Laptop" }),
    ).toHaveAttribute("href", "/inventory/items/item-laptop");
    expect(within(details).getByText("Outstanding")).toBeInTheDocument();
    expect(
      within(details).getByText(formatDisplayDate("2026-12-10T09:00:00.000Z")),
    ).toBeInTheDocument();

    const returnWorkflow = screen.getByRole("complementary", { name: "Return workflow" });
    expect(within(returnWorkflow).getByText("Remaining Quantity")).toBeInTheDocument();
    fireEvent.click(within(returnWorkflow).getByRole("button", { name: "Return" }));

    const dialog = await screen.findByRole("dialog", { name: "Return Inventory" });
    expect(within(dialog).getByText(/Remaining quantity:/)).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Quantity"), { target: { value: "9" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Return Inventory" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Return quantity must be within the remaining assigned quantity.",
    );
    expect(state.requests.filter((request) => request.path.endsWith("/returns"))).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText("Quantity"), { target: { value: "2" } });
    fireEvent.change(within(dialog).getByLabelText("Note"), {
      target: { value: "Partial return" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Return Inventory" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Return Inventory" })).not.toBeInTheDocument();
    });
    const returnRequests = state.requests.filter(
      (request) =>
        request.method === "POST" && request.path.endsWith("/inventory/assignments/asg-1/returns"),
    );
    expect(returnRequests).toHaveLength(1);
    expect(returnRequests[0]?.body).toEqual({ quantity: 2, note: "Partial return" });

    await waitFor(() => {
      expect(screen.getAllByText("Partially Returned").length).toBeGreaterThanOrEqual(1);
    });
    const updatedDetails = screen.getByRole("region", { name: "Assignment Details" });
    expect(within(updatedDetails).getAllByText("2").length).toBeGreaterThanOrEqual(2);
    expect(within(updatedDetails).getByText("Remaining Quantity")).toBeInTheDocument();
    expect(
      within(screen.getByRole("complementary", { name: "Return workflow" })).getByRole("button", {
        name: "Return",
      }),
    ).toBeEnabled();
  });

  it("disables Return for fully returned assignments and hides it from Members", async () => {
    installInventoryServer();
    const adminView = renderDetails("asg-3", SUPER_ADMIN);
    await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" });
    const workflow = screen.getByRole("complementary", { name: "Return workflow" });
    expect(within(workflow).getByRole("button", { name: "Return" })).toBeDisabled();
    expect(
      within(workflow).getByText("This assignment has been fully returned."),
    ).toBeInTheDocument();
    adminView.unmount();
    vi.restoreAllMocks();

    installInventoryServer({ viewerRole: "MEMBER" });
    renderDetails("asg-1", MEMBER);
    await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" });
    expect(screen.queryByRole("button", { name: "Return" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("complementary", { name: "Return workflow" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Only an Admin or Super Admin can process returns for this assignment."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Dell Latitude 5440 Laptop" }),
    ).not.toBeInTheDocument();
  });

  it("shows an honest unavailable state for unauthorized or missing assignment records", async () => {
    const state = installInventoryServer({ missing: { assignment: true } });
    const missingView = renderDetails("asg-1", SUPER_ADMIN);
    expect(await screen.findByText("Inventory assignment unavailable.")).toBeInTheDocument();
    state.missing.assignment = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Dell Latitude 5440 Laptop" }),
    ).toBeInTheDocument();
    missingView.unmount();
    vi.restoreAllMocks();

    installInventoryServer({ viewerRole: "MEMBER" });
    renderDetails("asg-3", MEMBER);
    expect(await screen.findByText("Inventory assignment unavailable.")).toBeInTheDocument();
  });
});
