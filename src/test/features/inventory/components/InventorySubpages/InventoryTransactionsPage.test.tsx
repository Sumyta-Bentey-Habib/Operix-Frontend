import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InventoryTransactionList } from "@/features/inventory/components/InventorySubpages/InventoryTransactionsPage";
import { formatDisplayDate } from "@/utils/date";
import { selectGlideOption } from "@/test/support/ui/glide-select";
import {
  ADMIN,
  MEMBER,
  SUPER_ADMIN,
  installInventoryServer,
  makeTransaction,
} from "./inventory-subpages-test-helpers";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const renderList = (viewer = SUPER_ADMIN) => {
  useAuthMock.mockReturnValue({ viewer });
  return render(<InventoryTransactionList />);
};

afterEach(() => {
  vi.restoreAllMocks();
  useAuthMock.mockReset();
});

describe("InventoryTransactionList", () => {
  it("renders the immutable ledger with actual fields and transaction-type styling", async () => {
    installInventoryServer();
    renderList(ADMIN);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Transactions" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Transactions" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Back to Inventory" })).toHaveAttribute(
      "href",
      "/inventory",
    );
    expect(
      screen.getByText("Immutable stock ledger. Corrections use new Adjustments."),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Filter by team ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by item ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by member ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by actor ID")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by transaction type" })).toHaveTextContent(
      "All types",
    );

    await screen.findByText("HP 58A Toner Cartridge");
    const region = screen.getByRole("region", { name: "Inventory transactions" });
    const tonerRow = region.querySelector<HTMLElement>('[data-transaction-row="tx-2"]');
    if (!tonerRow) throw new Error("Missing transaction row.");
    expect(within(tonerRow).getByText("HP 58A Toner Cartridge")).toBeInTheDocument();
    expect(within(tonerRow).getByText("IT-SUP-7001")).toBeInTheDocument();
    expect(within(tonerRow).getByText("Stock Out")).toBeInTheDocument();
    expect(within(tonerRow).getByText("2")).toBeInTheDocument();
    expect(within(tonerRow).getByText("10")).toBeInTheDocument();
    expect(within(tonerRow).getByText("8")).toBeInTheDocument();
    expect(within(tonerRow).getByText("Rafiq Hasan")).toBeInTheDocument();
    expect(within(tonerRow).getByText("EMP-001")).toBeInTheDocument();
    expect(within(tonerRow).getByText("Nadia Karim")).toBeInTheDocument();
    expect(within(tonerRow).getByText("Office request")).toBeInTheDocument();
    expect(within(tonerRow).getByText("Monthly supply")).toBeInTheDocument();
    expect(
      within(tonerRow).getByText(formatDisplayDate("2026-12-03T09:30:00.000Z")),
    ).toBeInTheDocument();
    expect(within(tonerRow).getByRole("link", { name: /HP 58A Toner Cartridge/ })).toHaveAttribute(
      "href",
      "/inventory/items/item-toner",
    );

    const stockInRow = region.querySelector<HTMLElement>('[data-transaction-row="tx-1"]');
    if (!stockInRow) throw new Error("Missing stock-in row.");
    expect(within(stockInRow).getByText("Stock In")).toBeInTheDocument();
    expect(within(stockInRow).getByText("Opening inventory balance")).toBeInTheDocument();
    expect(within(stockInRow).getByText("—")).toBeInTheDocument();

    const assignRow = region.querySelector<HTMLElement>('[data-transaction-row="tx-3"]');
    if (!assignRow) throw new Error("Missing assign row.");
    expect(within(assignRow).getByText("Assign")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 1–3 of 3 transactions",
    );
    expect(
      screen.queryByText(/Warehouse Movement|Purchase Order|Stock Valuation|Export|Import/i),
    ).not.toBeInTheDocument();
  });

  it("applies transaction filters with the exact query, validates dates and resets", async () => {
    const state = installInventoryServer();
    renderList(SUPER_ADMIN);
    await screen.findByText("HP 58A Toner Cartridge");

    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter by transaction type" }),
      "Stock Out",
    );
    fireEvent.change(screen.getByLabelText("Filter by team ID"), {
      target: { value: "team-2" },
    });
    fireEvent.change(screen.getByLabelText("Filter by item ID"), {
      target: { value: "item-toner" },
    });
    fireEvent.change(screen.getByLabelText("Filter by member ID"), {
      target: { value: "usr-member" },
    });
    fireEvent.change(screen.getByLabelText("Filter by actor ID"), {
      target: { value: "usr-admin" },
    });
    const fromValue = "2026-12-01T00:00";
    const toValue = "2026-12-20T00:00";
    fireEvent.change(screen.getByLabelText("Filter from date"), { target: { value: fromValue } });
    fireEvent.change(screen.getByLabelText("Filter to date"), { target: { value: toValue } });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      const last = state.requests
        .filter(
          (request) => request.method === "GET" && request.path.endsWith("/inventory/transactions"),
        )
        .at(-1);
      expect(last).toBeDefined();
      expect(Object.fromEntries(last?.search.entries() ?? [])).toEqual({
        page: "1",
        limit: "20",
        type: "STOCK_OUT",
        teamId: "team-2",
        itemId: "item-toner",
        memberId: "usr-member",
        actorId: "usr-admin",
        from: new Date(fromValue).toISOString(),
        to: new Date(toValue).toISOString(),
      });
    });
    expect(await screen.findByText("Monthly supply")).toBeInTheDocument();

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
          (request) => request.method === "GET" && request.path.endsWith("/inventory/transactions"),
        )
        .at(-1);
      expect(Object.fromEntries(last?.search.entries() ?? [])).toEqual({
        page: "1",
        limit: "20",
      });
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by transaction type" })).toHaveTextContent(
      "All types",
    );
  });

  it("renders loading, empty, error retry and pagination states", async () => {
    let resolveGate!: () => void;
    const gate = new Promise<void>((resolve) => {
      resolveGate = resolve;
    });
    installInventoryServer({ gate });
    const first = renderList(SUPER_ADMIN);
    expect(await screen.findByText("Loading transactions...")).toBeInTheDocument();
    resolveGate();
    await screen.findByText("HP 58A Toner Cartridge");
    first.unmount();
    vi.restoreAllMocks();

    installInventoryServer({ transactions: [] });
    const emptyRender = renderList(SUPER_ADMIN);
    expect(await screen.findByText("No Transactions")).toBeInTheDocument();
    expect(screen.getByText("No Inventory ledger entries match this view.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset filters" })).toBeInTheDocument();
    emptyRender.unmount();
    vi.restoreAllMocks();

    const errorState = installInventoryServer({ fail: { transactions: true } });
    const errorRender = renderList(SUPER_ADMIN);
    expect(await screen.findByText("Unable to load Inventory transactions.")).toBeInTheDocument();
    errorState.fail.transactions = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("HP 58A Toner Cartridge")).toBeInTheDocument();
    errorRender.unmount();
    vi.restoreAllMocks();

    const base = Date.UTC(2026, 11, 1, 8, 0, 0);
    const manyTransactions = Array.from({ length: 23 }, (_, index) =>
      makeTransaction({
        id: `tx-${String(index + 1).padStart(2, "0")}`,
        item: {
          id: `item-${index + 1}`,
          sku: `SKU-${index + 1}`,
          name: `Ledger Item ${String(index + 1).padStart(2, "0")}`,
        },
        note: `Entry ${index + 1}`,
        createdAt: new Date(base + index * 3_600_000).toISOString(),
      }),
    );
    installInventoryServer({ transactions: manyTransactions });
    renderList(SUPER_ADMIN);
    expect(await screen.findByText("Ledger Item 23")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 1–20 of 23 transactions",
    );
    expect(
      screen
        .getByRole("region", { name: "Inventory transactions" })
        .querySelectorAll("[data-transaction-row]"),
    ).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Ledger Item 03")).toBeInTheDocument();
    expect(document.querySelector("[data-inventory-pagination]")).toHaveTextContent(
      "Showing 21–23 of 23 transactions",
    );
  });

  it("does not request the ledger for a Member viewer", async () => {
    const state = installInventoryServer({ viewerRole: "MEMBER" });
    renderList(MEMBER);
    await waitFor(() => {
      expect(
        state.requests.some((request) => request.path.endsWith("/inventory/transactions")),
      ).toBe(false);
    });
    expect(
      screen.queryByRole("navigation", { name: "Inventory sections" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("HP 58A Toner Cartridge")).not.toBeInTheDocument();
  });
});
