import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InventoryLanding } from "@/features/inventory/components/InventoryLanding/InventoryLanding";
import { buildPageItems } from "@/features/inventory/components/InventoryLanding/InventoryLandingParts";
import type {
  InventoryAssignment,
  InventoryCategory,
  InventoryItem,
  InventorySummary,
} from "@/features/inventory/types/inventory.types";
import type { Team } from "@/features/teams/types/team.types";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const SUPER_ADMIN: OperixViewer = {
  userId: "usr-super-admin",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  scope: { type: "GLOBAL" },
};

const ADMIN: OperixViewer = {
  userId: "usr-admin",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1"] },
};

const MEMBER: OperixViewer = {
  userId: "usr-member",
  role: "MEMBER",
  status: "ACTIVE",
  scope: { type: "MEMBER", teamId: "team-1" },
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const makeItem = (overrides: Partial<InventoryItem> = {}): InventoryItem => ({
  id: "item-laptop",
  sku: "IT-LAP-1001",
  name: "Dell Latitude 5440 Laptop",
  description: "14-inch business laptop.",
  team: { id: "team-1", name: "Operations Team" },
  category: { id: "cat-1", name: "IT Equipment" },
  quantity: 14,
  lowStockThreshold: 5,
  isLowStock: false,
  isOutOfStock: false,
  isReturnable: true,
  isActive: true,
  createdAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
  ...overrides,
});

const defaultItems = (): InventoryItem[] => [
  makeItem(),
  makeItem({
    id: "item-toner",
    sku: "IT-SUP-7001",
    name: "HP 58A Toner Cartridge",
    description: "Black toner cartridge.",
    team: { id: "team-2", name: "Logistics Team" },
    category: { id: "cat-2", name: "Printers & Supplies" },
    quantity: 8,
    lowStockThreshold: 10,
    isLowStock: true,
    isOutOfStock: false,
    isReturnable: false,
    isActive: true,
    updatedAt: "2026-12-09T10:00:00.000Z",
  }),
  makeItem({
    id: "item-retired",
    sku: "IT-MON-0999",
    name: "Retired CRT Monitor",
    description: null,
    team: { id: "team-3", name: "Field Team" },
    category: null,
    quantity: 0,
    lowStockThreshold: 2,
    isLowStock: false,
    isOutOfStock: true,
    isReturnable: false,
    isActive: false,
    updatedAt: "2026-12-05T10:00:00.000Z",
  }),
  makeItem({
    id: "item-helmet",
    sku: "PPE-HEL-9001",
    name: "Safety Helmet (ANSI)",
    description: "Industrial safety helmet.",
    team: { id: "team-4", name: "Facilities Team" },
    category: { id: "cat-3", name: "Safety & PPE" },
    quantity: 56,
    lowStockThreshold: null,
    isLowStock: false,
    isOutOfStock: false,
    isReturnable: false,
    isActive: true,
    updatedAt: "2026-12-03T10:00:00.000Z",
  }),
];

const defaultSummary: InventorySummary = {
  activeItemCount: 3,
  inactiveItemCount: 1,
  lowStockItemCount: 1,
  outOfStockItemCount: 1,
  outstandingAssignmentCount: 7,
};

const defaultCategories: InventoryCategory[] = [
  {
    id: "cat-1",
    name: "IT Equipment",
    description: null,
    isActive: true,
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "cat-2",
    name: "Printers & Supplies",
    description: null,
    isActive: true,
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
];

const defaultTeams: Team[] = [
  {
    id: "team-1",
    name: "Operations Team",
    adminId: "admin-1",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "team-2",
    name: "Logistics Team",
    adminId: "admin-1",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
];

const makeAssignment = (overrides: Partial<InventoryAssignment> = {}): InventoryAssignment => ({
  id: "asg-1",
  item: {
    id: "item-laptop",
    sku: "IT-LAP-1001",
    name: "Dell Latitude 5440 Laptop",
    isReturnable: true,
  },
  member: {
    id: "usr-member",
    name: "Rafiq Hasan",
    employeeId: "EMP-001",
    designation: "Operations Associate",
  },
  quantity: 4,
  returnedQuantity: 0,
  remainingQuantity: 4,
  returnStatus: "OUTSTANDING",
  assignedAt: "2026-12-10T09:00:00.000Z",
  returnedAt: null,
  assignedBy: { id: "usr-admin", name: "Nadia Karim" },
  ...overrides,
});

const defaultAssignments = (): InventoryAssignment[] => [
  makeAssignment(),
  makeAssignment({
    id: "asg-2",
    item: {
      id: "item-toner",
      sku: "IT-SUP-7001",
      name: "HP 58A Toner Cartridge",
      isReturnable: false,
    },
    quantity: 2,
    returnedQuantity: 1,
    remainingQuantity: 1,
    returnStatus: "PARTIALLY_RETURNED",
    assignedAt: "2026-12-11T09:00:00.000Z",
  }),
];

interface ServerOptions {
  items?: InventoryItem[];
  summary?: InventorySummary;
  categories?: InventoryCategory[];
  teams?: Team[];
  assignments?: InventoryAssignment[];
  failSummary?: boolean;
  failItems?: boolean;
  failLowStock?: boolean;
  failAssignments?: boolean;
  gate?: Promise<void>;
}

interface ServerState {
  items: InventoryItem[];
  summary: InventorySummary;
  categories: InventoryCategory[];
  teams: Team[];
  assignments: InventoryAssignment[];
  failSummary: boolean;
  failItems: boolean;
  failLowStock: boolean;
  failAssignments: boolean;
  gate: Promise<void> | null;
  requests: URL[];
  itemQueries: URLSearchParams[];
  assignmentQueries: URLSearchParams[];
}

const errorResponse = (message: string) =>
  jsonResponse({ message, code: "API_ERROR", details: null }, 500);

const installServer = (options: ServerOptions = {}): ServerState => {
  const state: ServerState = {
    items: options.items ?? defaultItems(),
    summary: options.summary ?? defaultSummary,
    categories: options.categories ?? defaultCategories,
    teams: options.teams ?? defaultTeams,
    assignments: options.assignments ?? defaultAssignments(),
    failSummary: options.failSummary ?? false,
    failItems: options.failItems ?? false,
    failLowStock: options.failLowStock ?? false,
    failAssignments: options.failAssignments ?? false,
    gate: options.gate ?? null,
    requests: [],
    itemQueries: [],
    assignmentQueries: [],
  };

  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const url = new URL(raw);
    state.requests.push(url);
    if (state.gate) await state.gate;
    const method = (init?.method ?? "GET").toUpperCase();
    const path = url.pathname;

    if (path.endsWith("/inventory/summary") && method === "GET") {
      if (state.failSummary) return errorResponse("Unable to load inventory summary.");
      return jsonResponse(state.summary);
    }

    if (path.endsWith("/inventory/items") && method === "GET") {
      const params = new URLSearchParams(url.searchParams);
      state.itemQueries.push(params);
      const isAlertQuery = params.get("lowStock") === "true" && params.get("limit") === "5";
      if (isAlertQuery && state.failLowStock)
        return errorResponse("Unable to load low-stock items.");
      if (!isAlertQuery && state.failItems) return errorResponse("Unable to load inventory items.");

      let rows = [...state.items];
      const q = (params.get("q") ?? "").trim().toLowerCase();
      if (q) {
        rows = rows.filter(
          (item) => item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q),
        );
      }
      const categoryId = params.get("categoryId");
      if (categoryId) rows = rows.filter((item) => item.category?.id === categoryId);
      const teamId = params.get("teamId");
      if (teamId) rows = rows.filter((item) => item.team.id === teamId);
      const isActive = params.get("isActive");
      if (isActive === "true") rows = rows.filter((item) => item.isActive);
      if (isActive === "false") rows = rows.filter((item) => !item.isActive);
      const isReturnable = params.get("isReturnable");
      if (isReturnable === "true") rows = rows.filter((item) => item.isReturnable);
      if (isReturnable === "false") rows = rows.filter((item) => !item.isReturnable);
      const lowStock = params.get("lowStock");
      if (lowStock === "true") rows = rows.filter((item) => item.isLowStock);
      if (lowStock === "false") rows = rows.filter((item) => !item.isLowStock);
      rows.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

      const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
      const limit = Math.min(100, Math.max(1, Number(params.get("limit") ?? "20") || 20));
      const total = rows.length;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
      const start = (page - 1) * limit;
      return jsonResponse({
        data: rows.slice(start, start + limit),
        meta: { page, limit, total, totalPages },
      });
    }

    if (path.endsWith("/inventory/categories") && method === "GET") {
      return jsonResponse({
        data: state.categories,
        meta: { page: 1, limit: 100, total: state.categories.length, totalPages: 1 },
      });
    }

    if (path.endsWith("/teams") && method === "GET") {
      return jsonResponse({
        data: state.teams,
        meta: { page: 1, limit: 100, total: state.teams.length, totalPages: 1 },
      });
    }

    if (path.endsWith("/inventory/assignments") && method === "GET") {
      const params = new URLSearchParams(url.searchParams);
      state.assignmentQueries.push(params);
      if (state.failAssignments) return errorResponse("Unable to load inventory assignments.");
      let rows = [...state.assignments];
      const itemId = params.get("itemId");
      if (itemId) rows = rows.filter((assignment) => assignment.item.id === itemId);
      const returnStatus = params.get("returnStatus");
      if (returnStatus)
        rows = rows.filter((assignment) => assignment.returnStatus === returnStatus);
      const from = params.get("from");
      if (from)
        rows = rows.filter((assignment) => new Date(assignment.assignedAt) >= new Date(from));
      const to = params.get("to");
      if (to) rows = rows.filter((assignment) => new Date(assignment.assignedAt) <= new Date(to));
      rows.sort((a, b) => b.assignedAt.localeCompare(a.assignedAt) || b.id.localeCompare(a.id));
      const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
      const limit = Math.min(100, Math.max(1, Number(params.get("limit") ?? "20") || 20));
      const total = rows.length;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
      const start = (page - 1) * limit;
      return jsonResponse({
        data: rows.slice(start, start + limit),
        meta: { page, limit, total, totalPages },
      });
    }

    return jsonResponse({ message: "Not found.", code: "API_ERROR", details: null }, 404);
  });

  return state;
};

const mainItemQueries = (state: ServerState) =>
  state.itemQueries.filter(
    (params) => !(params.get("lowStock") === "true" && params.get("limit") === "5"),
  );

const lastMainItemQuery = (state: ServerState): URLSearchParams => {
  const queries = mainItemQueries(state);
  const last = queries[queries.length - 1];
  if (!last) throw new Error("No main inventory items query was recorded.");
  return last;
};

const lastAssignmentQuery = (state: ServerState): URLSearchParams => {
  const last = state.assignmentQueries[state.assignmentQueries.length - 1];
  if (!last) throw new Error("No assignment query was recorded.");
  return last;
};

const renderLanding = (viewer: OperixViewer) => {
  useAuthMock.mockReturnValue({ viewer });
  return render(<InventoryLanding />);
};

const kpiCard = (key: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[data-inventory-kpi="${key}"]`);
  if (!element) throw new Error(`Missing KPI card for ${key}.`);
  return element;
};

const rowFor = (container: HTMLElement, itemId: string): HTMLElement => {
  const row = container.querySelector<HTMLElement>(`[data-inventory-row="${itemId}"]`);
  if (!row) throw new Error(`Missing inventory row for ${itemId}.`);
  return row;
};

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

afterEach(() => {
  vi.restoreAllMocks();
  useAuthMock.mockReset();
});

describe("InventoryLanding — manager workspace", () => {
  it("renders the summary and header controls from API values without unsupported metrics", async () => {
    const state = installServer();
    renderLanding(SUPER_ADMIN);

    expect(await screen.findByRole("heading", { level: 1, name: "Inventory" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    await screen.findByText("Dell Latitude 5440 Laptop");

    expect(kpiCard("active")).toHaveTextContent("Active Items");
    expect(within(kpiCard("active")).getByText("3")).toBeInTheDocument();
    expect(kpiCard("inactive")).toHaveTextContent("Inactive Items");
    expect(within(kpiCard("inactive")).getByText("1")).toBeInTheDocument();
    expect(kpiCard("low-stock")).toHaveTextContent("Low Stock");
    expect(within(kpiCard("low-stock")).getByText("1")).toBeInTheDocument();
    expect(kpiCard("out-of-stock")).toHaveTextContent("Out of Stock");
    expect(within(kpiCard("out-of-stock")).getByText("1")).toBeInTheDocument();
    expect(kpiCard("assignments")).toHaveTextContent("Assignments");
    expect(within(kpiCard("assignments")).getByText("7")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Add Item" })).toHaveAttribute(
      "href",
      "/inventory/items/new",
    );
    expect(screen.getByRole("link", { name: "Categories" })).toHaveAttribute(
      "href",
      "/inventory/categories",
    );
    expect(screen.getByRole("link", { name: "Assignments" })).toHaveAttribute(
      "href",
      "/inventory/assignments",
    );
    expect(screen.getByRole("link", { name: "Transactions" })).toHaveAttribute(
      "href",
      "/inventory/transactions",
    );

    expect(
      screen.queryByText(
        /Warehouse|Stock Value|Pending Reorders|Unit Cost|Import Stock|Reorder Suggestions|Export/i,
      ),
    ).not.toBeInTheDocument();

    expect(mainItemQueries(state)).toHaveLength(1);
    expect(lastMainItemQuery(state).get("page")).toBe("1");
    expect(lastMainItemQuery(state).get("limit")).toBe("10");
    expect(
      state.itemQueries.some(
        (query) => query.get("lowStock") === "true" && query.get("limit") === "5",
      ),
    ).toBe(true);
  });

  it("renders inventory rows with supported fields, stock states and detail links", async () => {
    installServer();
    const { container } = renderLanding(SUPER_ADMIN);
    await screen.findByText("Dell Latitude 5440 Laptop");
    await waitFor(() => {
      expect(container.querySelector('[data-inventory-row="item-toner"]')).not.toBeNull();
    });

    const laptop = rowFor(container, "item-laptop");
    expect(within(laptop).getByText("Dell Latitude 5440 Laptop")).toBeInTheDocument();
    expect(within(laptop).getByText("14-inch business laptop.")).toBeInTheDocument();
    expect(within(laptop).getByText("IT-LAP-1001")).toBeInTheDocument();
    expect(within(laptop).getByText("IT Equipment")).toBeInTheDocument();
    expect(within(laptop).getByText("Operations Team")).toBeInTheDocument();
    expect(within(laptop).getByText("14")).toBeInTheDocument();
    expect(within(laptop).getByText("5")).toBeInTheDocument();
    expect(within(laptop).getByText("In Stock")).toBeInTheDocument();
    expect(within(laptop).getByText("Returnable")).toBeInTheDocument();
    expect(
      within(laptop).getByText(formatDisplayDate("2026-12-02T10:00:00.000Z")),
    ).toBeInTheDocument();
    const laptopLink = within(laptop).getByRole("link", {
      name: "View Dell Latitude 5440 Laptop",
    });
    expect(laptopLink).toHaveAttribute("href", "/inventory/items/item-laptop");

    const toner = rowFor(container, "item-toner");
    expect(within(toner).getByText("Low Stock")).toBeInTheDocument();
    expect(within(toner).getAllByText("8").length).toBeGreaterThanOrEqual(1);
    expect(within(toner).getByText("10")).toBeInTheDocument();
    expect(within(toner).getByText("Consumable")).toBeInTheDocument();

    const retired = rowFor(container, "item-retired");
    expect(within(retired).getByText("Out of Stock")).toBeInTheDocument();
    expect(within(retired).getByText("Inactive")).toBeInTheDocument();
    expect(within(retired).getByText("Uncategorized")).toBeInTheDocument();
    expect(within(retired).getByText("No description")).toBeInTheDocument();

    const helmet = rowFor(container, "item-helmet");
    expect(within(helmet).getByText("—")).toBeInTheDocument();
    expect(within(helmet).getByText("In Stock")).toBeInTheDocument();
  });

  it("loads low-stock alerts from the active lowStock filter and applies view-all to the table", async () => {
    const state = installServer();
    renderLanding(SUPER_ADMIN);
    await screen.findByText("Dell Latitude 5440 Laptop");

    const alerts = screen.getByRole("region", { name: "Low-Stock Alerts" });
    await within(alerts).findByText("HP 58A Toner Cartridge");
    expect(within(alerts).getByText("8 / 10")).toBeInTheDocument();
    expect(
      within(alerts).getByRole("link", { name: "View low-stock item HP 58A Toner Cartridge" }),
    ).toHaveAttribute("href", "/inventory/items/item-toner");

    const alertQuery = state.itemQueries.find(
      (query) => query.get("lowStock") === "true" && query.get("limit") === "5",
    );
    if (!alertQuery) throw new Error("No low-stock alert query recorded.");
    expect(Object.fromEntries(alertQuery.entries())).toEqual({
      page: "1",
      limit: "5",
      isActive: "true",
      lowStock: "true",
    });

    fireEvent.click(within(alerts).getByRole("button", { name: /View all/i }));

    await waitFor(() => {
      expect(lastMainItemQuery(state).get("lowStock")).toBe("true");
      expect(lastMainItemQuery(state).get("isActive")).toBe("true");
    });
    expect(lastMainItemQuery(state).get("limit")).toBe("10");
    expect(screen.getByRole("combobox", { name: "Filter by stock level" })).toHaveValue("LOW");
    expect(screen.getByRole("combobox", { name: "Filter by item status" })).toHaveValue("TRUE");
  });

  it("excludes inactive low-stock items from alerts to match the summary scope", async () => {
    const state = installServer({
      items: [
        makeItem({
          id: "item-active-low",
          sku: "IT-SUP-1001",
          name: "Active Low Cartridge",
          quantity: 2,
          lowStockThreshold: 10,
          isLowStock: true,
          isOutOfStock: false,
          isReturnable: false,
          isActive: true,
        }),
        makeItem({
          id: "item-inactive-low",
          sku: "IT-SUP-1002",
          name: "Inactive Low Cartridge",
          quantity: 1,
          lowStockThreshold: 10,
          isLowStock: true,
          isOutOfStock: false,
          isReturnable: false,
          isActive: false,
        }),
      ],
      summary: {
        activeItemCount: 1,
        inactiveItemCount: 1,
        lowStockItemCount: 1,
        outOfStockItemCount: 0,
        outstandingAssignmentCount: 0,
      },
    });
    renderLanding(SUPER_ADMIN);

    const alerts = screen.getByRole("region", { name: "Low-Stock Alerts" });
    await within(alerts).findByText("Active Low Cartridge");
    await waitFor(() => {
      expect(screen.queryByText("Inactive Low Cartridge")).toBeInTheDocument();
    });
    expect(document.querySelector('[data-inventory-row="item-inactive-low"]')).not.toBeNull();
    expect(within(alerts).queryByText("Inactive Low Cartridge")).not.toBeInTheDocument();
    expect(within(alerts).getAllByRole("listitem")).toHaveLength(1);

    const alertQuery = state.itemQueries.find(
      (query) => query.get("lowStock") === "true" && query.get("limit") === "5",
    );
    if (!alertQuery) throw new Error("No low-stock alert query recorded.");
    expect(alertQuery.get("isActive")).toBe("true");
  });

  it("applies supported filters with the exact query contract and resets them", async () => {
    const state = installServer();
    renderLanding(SUPER_ADMIN);
    await screen.findByText("Dell Latitude 5440 Laptop");
    await screen.findByRole("option", { name: "IT Equipment" });
    await screen.findByRole("option", { name: "Operations Team" });

    fireEvent.change(screen.getByRole("searchbox", { name: "Search inventory items" }), {
      target: { value: "dell" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by category" }), {
      target: { value: "cat-1" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by team" }), {
      target: { value: "team-1" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by item status" }), {
      target: { value: "TRUE" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by type" }), {
      target: { value: "TRUE" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by stock level" }), {
      target: { value: "LOW" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      expect(Object.fromEntries(lastMainItemQuery(state).entries())).toEqual({
        page: "1",
        limit: "10",
        q: "dell",
        categoryId: "cat-1",
        teamId: "team-1",
        isActive: "true",
        isReturnable: "true",
        lowStock: "true",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => {
      expect(Object.fromEntries(lastMainItemQuery(state).entries())).toEqual({
        page: "1",
        limit: "10",
      });
    });
    expect(screen.getByRole("searchbox", { name: "Search inventory items" })).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Filter by category" })).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Filter by stock level" })).toHaveValue("ALL");
  });

  it("paginates items and changes rows per page", async () => {
    const items = Array.from({ length: 26 }, (_, index) =>
      makeItem({
        id: `item-${String(index + 1).padStart(2, "0")}`,
        sku: `SKU-${String(index + 1).padStart(3, "0")}`,
        name: `Item ${String(index + 1).padStart(2, "0")}`,
        description: `Description ${index + 1}`,
        isReturnable: false,
        quantity: 30,
        lowStockThreshold: 5,
      }),
    );
    const state = installServer({
      items,
      summary: {
        activeItemCount: 26,
        inactiveItemCount: 0,
        lowStockItemCount: 0,
        outOfStockItemCount: 0,
        outstandingAssignmentCount: 0,
      },
    });
    const { container } = renderLanding(SUPER_ADMIN);
    await screen.findByText("Item 01");

    const pagination = container.querySelector<HTMLElement>("[data-inventory-pagination]");
    expect(pagination).not.toBeNull();
    expect(pagination).toHaveTextContent("Showing 1–10 of 26 items");
    expect(container.querySelectorAll("[data-inventory-row]")).toHaveLength(10);

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => {
      expect(lastMainItemQuery(state).get("page")).toBe("2");
    });
    await screen.findByText("Item 11");
    expect(pagination).toHaveTextContent("Showing 11–20 of 26 items");
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");

    fireEvent.click(screen.getByRole("button", { name: "Page 3" }));
    await waitFor(() => {
      expect(lastMainItemQuery(state).get("page")).toBe("3");
    });
    await screen.findByText("Item 21");
    expect(pagination).toHaveTextContent("Showing 21–26 of 26 items");
    expect(container.querySelectorAll("[data-inventory-row]")).toHaveLength(6);

    fireEvent.change(screen.getByRole("combobox", { name: "Rows per page" }), {
      target: { value: "20" },
    });
    await waitFor(() => {
      expect(Object.fromEntries(lastMainItemQuery(state).entries())).toEqual({
        page: "1",
        limit: "20",
      });
    });
    await screen.findByText("Item 01");
    expect(pagination).toHaveTextContent("Showing 1–20 of 26 items");
    expect(container.querySelectorAll("[data-inventory-row]")).toHaveLength(20);
  });

  it("shows loading states until the API responds", async () => {
    const gate = deferred();
    installServer({ gate: gate.promise });
    renderLanding(SUPER_ADMIN);

    expect(await screen.findByText("Loading inventory summary...")).toBeInTheDocument();
    expect(screen.getByText("Loading inventory items...")).toBeInTheDocument();
    expect(screen.getByText("Loading low-stock alerts...")).toBeInTheDocument();
    expect(screen.queryByText("No Inventory Items")).not.toBeInTheDocument();

    gate.resolve();
    expect(
      await screen.findByText("Dell Latitude 5440 Laptop", {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText("Loading inventory items...")).not.toBeInTheDocument();
    });
  });

  it("recovers from a summary failure via retry", async () => {
    const state = installServer({ failSummary: true });
    renderLanding(SUPER_ADMIN);

    expect(await screen.findByText("Unable to load inventory summary.")).toBeInTheDocument();
    state.failSummary = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("Active Items");
    expect(screen.queryByText("Unable to load inventory summary.")).not.toBeInTheDocument();
  });

  it("recovers from an items failure via retry", async () => {
    const state = installServer({ failItems: true });
    const { container } = renderLanding(SUPER_ADMIN);

    expect(await screen.findByText("Unable to load inventory items.")).toBeInTheDocument();
    state.failItems = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => {
      expect(container.querySelector('[data-inventory-row="item-laptop"]')).not.toBeNull();
    });
    expect(screen.queryByText("Unable to load inventory items.")).not.toBeInTheDocument();
  });

  it("recovers from a low-stock alerts failure via retry", async () => {
    const state = installServer({ failLowStock: true });
    renderLanding(SUPER_ADMIN);

    await screen.findByText("Dell Latitude 5440 Laptop");
    expect(await screen.findByText("Unable to load low-stock items.")).toBeInTheDocument();
    state.failLowStock = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    const alerts = screen.getByRole("region", { name: "Low-Stock Alerts" });
    await within(alerts).findByText("HP 58A Toner Cartridge");
    expect(within(alerts).queryByText("Unable to load low-stock items.")).not.toBeInTheDocument();
  });

  it("renders honest empty states with genuine zero counts", async () => {
    installServer({
      items: [],
      summary: {
        activeItemCount: 0,
        inactiveItemCount: 0,
        lowStockItemCount: 0,
        outOfStockItemCount: 0,
        outstandingAssignmentCount: 0,
      },
    });
    renderLanding(ADMIN);

    expect(await screen.findByText("No Inventory Items")).toBeInTheDocument();
    expect(screen.getByText("No Items match this Inventory view.")).toBeInTheDocument();
    expect(screen.getByText("No low-stock items")).toBeInTheDocument();
    await screen.findByText("Active Items");
    for (const key of ["active", "inactive", "low-stock", "out-of-stock", "assignments"]) {
      expect(within(kpiCard(key)).getByText("0")).toBeInTheDocument();
    }
  });

  it("refreshes the summary and item list from their explicit controls", async () => {
    const state = installServer();
    renderLanding(SUPER_ADMIN);
    await screen.findByText("Dell Latitude 5440 Laptop");

    const summaryCalls = () =>
      state.requests.filter((url) => url.pathname.endsWith("/inventory/summary")).length;
    const beforeSummary = summaryCalls();
    fireEvent.click(screen.getByRole("button", { name: "Refresh summary" }));
    await waitFor(() => {
      expect(summaryCalls()).toBe(beforeSummary + 1);
    });

    const beforeItems = mainItemQueries(state).length;
    fireEvent.click(screen.getByRole("button", { name: "Refresh inventory items" }));
    await waitFor(() => {
      expect(mainItemQueries(state).length).toBe(beforeItems + 1);
    });
  });
});

describe("InventoryLanding — Member assigned inventory", () => {
  it("renders only member assignment data and links, without manager-only controls", async () => {
    const state = installServer();
    renderLanding(MEMBER);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Assigned Inventory" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    await screen.findByText("Dell Latitude 5440 Laptop");

    const assignmentRow = document.querySelector<HTMLElement>('[data-assignment-row="asg-1"]');
    expect(assignmentRow).not.toBeNull();
    if (assignmentRow) {
      expect(within(assignmentRow).getByText("IT-LAP-1001")).toBeInTheDocument();
      expect(within(assignmentRow).getByText("Rafiq Hasan")).toBeInTheDocument();
      expect(within(assignmentRow).getByText("EMP-001")).toBeInTheDocument();
      expect(within(assignmentRow).getByText("Outstanding")).toBeInTheDocument();
      const link = within(assignmentRow).getByRole("link", {
        name: "View assignment for Dell Latitude 5440 Laptop",
      });
      expect(link).toHaveAttribute("href", "/inventory/assignments/asg-1");
    }

    expect(screen.queryByRole("link", { name: "Add Item" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Categories" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Transactions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Filter by team" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Filter by category" })).not.toBeInTheDocument();
    expect(state.requests.length).toBeGreaterThan(0);
    expect(state.requests.every((url) => url.pathname.endsWith("/inventory/assignments"))).toBe(
      true,
    );
  });

  it("applies assignment filters, validates the date range and resets", async () => {
    const state = installServer();
    renderLanding(MEMBER);
    await screen.findByText("Dell Latitude 5440 Laptop");

    const fromValue = "2026-12-01T00:00";
    const toValue = "2026-12-20T00:00";
    fireEvent.change(screen.getByRole("textbox", { name: "Filter by item ID" }), {
      target: { value: "item-laptop" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by return status" }), {
      target: { value: "OUTSTANDING" },
    });
    fireEvent.change(screen.getByLabelText("Filter from date"), {
      target: { value: fromValue },
    });
    fireEvent.change(screen.getByLabelText("Filter to date"), {
      target: { value: toValue },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      expect(Object.fromEntries(lastAssignmentQuery(state).entries())).toEqual({
        page: "1",
        limit: "20",
        itemId: "item-laptop",
        returnStatus: "OUTSTANDING",
        from: new Date(fromValue).toISOString(),
        to: new Date(toValue).toISOString(),
      });
    });

    const callsAfterFilter = state.assignmentQueries.length;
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
    expect(state.assignmentQueries.length).toBe(callsAfterFilter);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => {
      expect(Object.fromEntries(lastAssignmentQuery(state).entries())).toEqual({
        page: "1",
        limit: "20",
      });
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Filter by item ID" })).toHaveValue("");
  });

  it("shows member assignment empty, error and pagination states", async () => {
    const state = installServer({ failAssignments: true });
    const firstRender = renderLanding(MEMBER);
    await screen.findByText("Unable to load inventory assignments.");
    state.failAssignments = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("Dell Latitude 5440 Laptop");
    expect(screen.queryByText("Unable to load inventory assignments.")).not.toBeInTheDocument();
    firstRender.unmount();

    vi.restoreAllMocks();
    installServer({ assignments: [] });
    const emptyRender = renderLanding(MEMBER);
    expect(await screen.findByText("No Assignments")).toBeInTheDocument();
    expect(screen.getByText("No Inventory Assignments match this view.")).toBeInTheDocument();
    emptyRender.unmount();

    vi.restoreAllMocks();
    const baseTime = Date.UTC(2026, 11, 1, 9, 0, 0);
    const manyAssignments = Array.from({ length: 23 }, (_, index) =>
      makeAssignment({
        id: `asg-${String(index + 1).padStart(2, "0")}`,
        item: {
          id: `item-${index + 1}`,
          sku: `SKU-${index + 1}`,
          name: `Assigned Item ${String(index + 1).padStart(2, "0")}`,
          isReturnable: true,
        },
        assignedAt: new Date(baseTime + index * 3_600_000).toISOString(),
      }),
    );
    const pagedState = installServer({ assignments: manyAssignments });
    const { container } = renderLanding(MEMBER);
    await screen.findByText("Assigned Item 23");

    const pagination = container.querySelector<HTMLElement>("[data-inventory-pagination]");
    expect(pagination).toHaveTextContent("Showing 1–20 of 23 assignments");
    expect(container.querySelectorAll("[data-assignment-row]")).toHaveLength(20);

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => {
      expect(lastAssignmentQuery(pagedState).get("page")).toBe("2");
    });
    await screen.findByText("Assigned Item 03");
    expect(pagination).toHaveTextContent("Showing 21–23 of 23 assignments");
    expect(container.querySelectorAll("[data-assignment-row]")).toHaveLength(3);
  });
});

describe("Inventory pagination window helper", () => {
  it("builds compact page windows with ellipses for large ranges", () => {
    expect(buildPageItems(1, 0)).toEqual([]);
    expect(buildPageItems(1, 3)).toEqual([1, 2, 3]);
    expect(buildPageItems(2, 12)).toEqual([1, 2, 3, 4, 5, "ellipsis", 12]);
    expect(buildPageItems(6, 12)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 12]);
    expect(buildPageItems(11, 12)).toEqual([1, "ellipsis", 8, 9, 10, 11, 12]);
  });
});
