import { vi } from "vitest";
import type {
  InventoryAdjustmentDirection,
  InventoryAssignment,
  InventoryCategory,
  InventoryItem,
  InventoryReturnStatus,
  InventoryTransaction,
} from "@/features/inventory/types/inventory.types";
import type { Member } from "@/features/members/types/member.types";
import type { Team } from "@/features/teams/types/team.types";
import type { OperixViewer } from "@/types/auth";

export const SUPER_ADMIN: OperixViewer = {
  userId: "usr-super-admin",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  scope: { type: "GLOBAL" },
};

export const ADMIN: OperixViewer = {
  userId: "usr-admin",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1", "team-2"] },
};

export const MEMBER: OperixViewer = {
  userId: "usr-member",
  role: "MEMBER",
  status: "ACTIVE",
  scope: { type: "MEMBER", teamId: "team-1" },
};

export const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export const errorResponse = (message: string, code = "API_ERROR", status = 500) =>
  jsonResponse({ message, code, details: null }, status);

export const makeCategory = (overrides: Partial<InventoryCategory> = {}): InventoryCategory => ({
  id: "cat-1",
  name: "IT Equipment",
  description: "Laptops, monitors and peripherals.",
  isActive: true,
  createdAt: "2026-11-01T09:00:00.000Z",
  updatedAt: "2026-11-20T09:00:00.000Z",
  ...overrides,
});

export const makeItem = (overrides: Partial<InventoryItem> = {}): InventoryItem => ({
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

export const makeAssignment = (
  overrides: Partial<InventoryAssignment> = {},
): InventoryAssignment => ({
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

export const makeTransaction = (
  overrides: Partial<InventoryTransaction> = {},
): InventoryTransaction => ({
  id: "tx-1",
  item: { id: "item-laptop", sku: "IT-LAP-1001", name: "Dell Latitude 5440 Laptop" },
  type: "STOCK_IN",
  quantity: 10,
  previousQuantity: 0,
  resultingQuantity: 10,
  member: null,
  actor: { id: "usr-admin", name: "Nadia Karim" },
  assignmentId: null,
  reason: null,
  note: "Opening inventory balance",
  createdAt: "2026-12-01T08:00:00.000Z",
  ...overrides,
});

export const defaultCategories = (): InventoryCategory[] => [
  makeCategory(),
  makeCategory({
    id: "cat-2",
    name: "Printers & Supplies",
    description: "Printers and toner cartridges.",
  }),
  makeCategory({
    id: "cat-3",
    name: "Safety & PPE",
    description: "Protective and safety equipment.",
  }),
  makeCategory({
    id: "cat-4",
    name: "Legacy Assets",
    description: "Archived categories retained for reference.",
    isActive: false,
  }),
];

export const defaultItems = (): InventoryItem[] => [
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
    isReturnable: false,
  }),
  makeItem({
    id: "item-retired",
    sku: "IT-MON-0999",
    name: "Retired CRT Monitor",
    description: null,
    team: { id: "team-1", name: "Operations Team" },
    category: null,
    quantity: 0,
    lowStockThreshold: 2,
    isOutOfStock: true,
    isReturnable: false,
    isActive: false,
  }),
];

export const defaultTeams = (): Team[] => [
  {
    id: "team-1",
    name: "Operations Team",
    adminId: "usr-admin",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "team-2",
    name: "Logistics Team",
    adminId: "usr-admin",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
];

export const defaultMembers = (): Member[] => [
  {
    id: "usr-member",
    name: "Rafiq Hasan",
    email: "rafiq@operix.example",
    employeeId: "EMP-001",
    designation: "Operations Associate",
    role: "MEMBER",
    status: "ACTIVE",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "member-2",
    name: "Tanvir Ahmed",
    email: "tanvir@operix.example",
    employeeId: "EMP-003",
    designation: "Logistics Coordinator",
    role: "MEMBER",
    status: "ACTIVE",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "member-3",
    name: "Sadia Islam",
    email: "sadia@operix.example",
    employeeId: "EMP-002",
    designation: "Field Officer",
    role: "MEMBER",
    status: "INACTIVE",
    createdAt: "2026-11-01T09:00:00.000Z",
    updatedAt: "2026-11-01T09:00:00.000Z",
  },
];

export const defaultAssignments = (): InventoryAssignment[] => [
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
  makeAssignment({
    id: "asg-3",
    item: {
      id: "item-laptop",
      sku: "IT-LAP-1001",
      name: "Dell Latitude 5440 Laptop",
      isReturnable: true,
    },
    member: {
      id: "member-2",
      name: "Tanvir Ahmed",
      employeeId: "EMP-003",
      designation: "Logistics Coordinator",
    },
    quantity: 2,
    returnedQuantity: 2,
    remainingQuantity: 0,
    returnStatus: "RETURNED",
    assignedAt: "2026-12-09T09:00:00.000Z",
    returnedAt: "2026-12-12T10:00:00.000Z",
  }),
];

export const defaultTransactions = (): InventoryTransaction[] => [
  makeTransaction(),
  makeTransaction({
    id: "tx-2",
    item: { id: "item-toner", sku: "IT-SUP-7001", name: "HP 58A Toner Cartridge" },
    type: "STOCK_OUT",
    quantity: 2,
    previousQuantity: 10,
    resultingQuantity: 8,
    member: { id: "usr-member", name: "Rafiq Hasan", employeeId: "EMP-001" },
    reason: "Office request",
    note: "Monthly supply",
    createdAt: "2026-12-03T09:30:00.000Z",
  }),
  makeTransaction({
    id: "tx-3",
    type: "ASSIGN",
    quantity: 4,
    previousQuantity: 14,
    resultingQuantity: 10,
    member: { id: "usr-member", name: "Rafiq Hasan", employeeId: "EMP-001" },
    assignmentId: "asg-1",
    note: "Handover",
    createdAt: "2026-12-10T09:00:00.000Z",
  }),
];

export type ServerFailureKey =
  | "item"
  | "items"
  | "createItem"
  | "updateItem"
  | "categories"
  | "category"
  | "createCategory"
  | "updateCategory"
  | "assignments"
  | "assignment"
  | "createAssignment"
  | "returnAssignment"
  | "transactions"
  | "teams"
  | "members"
  | "stockIn"
  | "stockOut"
  | "adjustment";

export interface ServerState {
  viewerRole: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  items: InventoryItem[];
  categories: InventoryCategory[];
  assignments: InventoryAssignment[];
  transactions: InventoryTransaction[];
  teams: Team[];
  members: Member[];
  fail: Partial<Record<ServerFailureKey, boolean>>;
  missing: { item?: boolean; category?: boolean; assignment?: boolean };
  gate: Promise<void> | null;
  requests: Array<{
    method: string;
    path: string;
    search: URLSearchParams;
    body: Record<string, unknown> | null;
  }>;
}

interface ServerOptions {
  viewerRole?: ServerState["viewerRole"];
  items?: InventoryItem[];
  categories?: InventoryCategory[];
  assignments?: InventoryAssignment[];
  transactions?: InventoryTransaction[];
  teams?: Team[];
  members?: Member[];
  fail?: ServerState["fail"];
  missing?: ServerState["missing"];
  gate?: Promise<void>;
}

const paginate = <T>(rows: T[], pageRaw: string | null, limitRaw: string | null) => {
  const page = Math.max(1, Number(pageRaw ?? "1") || 1);
  const limit = Math.min(100, Math.max(1, Number(limitRaw ?? "20") || 20));
  const total = rows.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const start = (page - 1) * limit;
  return { data: rows.slice(start, start + limit), meta: { page, limit, total, totalPages } };
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export const installInventoryServer = (options: ServerOptions = {}): ServerState => {
  const state: ServerState = {
    viewerRole: options.viewerRole ?? "SUPER_ADMIN",
    items: options.items ?? defaultItems(),
    categories: options.categories ?? defaultCategories(),
    assignments: options.assignments ?? defaultAssignments(),
    transactions: options.transactions ?? defaultTransactions(),
    teams: options.teams ?? defaultTeams(),
    members: options.members ?? defaultMembers(),
    fail: { ...(options.fail ?? {}) },
    missing: { ...(options.missing ?? {}) },
    gate: options.gate ?? null,
    requests: [],
  };

  const isMember = () => state.viewerRole === "MEMBER";
  const isManager = () => state.viewerRole !== "MEMBER";

  const scopedAssignments = () => {
    if (!isMember()) return state.assignments;
    return state.assignments.filter((assignment) => assignment.member.id === "usr-member");
  };

  const findScopedAssignment = (id: string) =>
    scopedAssignments().find((assignment) => assignment.id === id);

  const findItem = (id: string) => state.items.find((item) => item.id === id);

  const recomputeItem = (item: InventoryItem) => {
    item.isOutOfStock = item.quantity === 0;
    item.isLowStock =
      item.lowStockThreshold !== null &&
      item.quantity > 0 &&
      item.quantity <= item.lowStockThreshold;
  };

  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const url = new URL(raw);
    if (state.gate) await state.gate;
    const method = (init?.method ?? "GET").toUpperCase();
    const path = url.pathname;
    let body: Record<string, unknown> | null = null;
    if (typeof init?.body === "string" && init.body.trim().length > 0) {
      try {
        body = asRecord(JSON.parse(init.body));
      } catch {
        body = null;
      }
    }
    state.requests.push({ method, path, search: new URLSearchParams(url.searchParams), body });

    const failed = (key: ServerFailureKey) => state.fail[key] === true;
    const failure = (message: string) => errorResponse(message, "API_ERROR", 500);

    // Teams and Members (pickers)
    if (path.endsWith("/teams") && method === "GET") {
      if (failed("teams")) return failure("Unable to load Teams.");
      return jsonResponse(
        paginate(state.teams, url.searchParams.get("page"), url.searchParams.get("limit")),
      );
    }
    if (path.endsWith("/members") && method === "GET") {
      if (failed("members")) return failure("Unable to load Members.");
      return jsonResponse(
        paginate(state.members, url.searchParams.get("page"), url.searchParams.get("limit")),
      );
    }

    // Transactions
    if (path.endsWith("/inventory/transactions") && method === "GET") {
      if (!isManager()) {
        return errorResponse("You do not have access to inventory transactions.", "FORBIDDEN", 403);
      }
      if (failed("transactions")) return failure("Unable to load Inventory transactions.");
      let rows = [...state.transactions];
      const type = url.searchParams.get("type");
      if (type) rows = rows.filter((row) => row.type === type);
      const itemId = url.searchParams.get("itemId");
      if (itemId) rows = rows.filter((row) => row.item.id === itemId);
      const memberId = url.searchParams.get("memberId");
      if (memberId) rows = rows.filter((row) => row.member?.id === memberId);
      const actorId = url.searchParams.get("actorId");
      if (actorId) rows = rows.filter((row) => row.actor.id === actorId);
      const teamId = url.searchParams.get("teamId");
      if (teamId) {
        rows = rows.filter((row) => findItem(row.item.id)?.team.id === teamId);
      }
      const from = url.searchParams.get("from");
      if (from) rows = rows.filter((row) => new Date(row.createdAt) >= new Date(from));
      const to = url.searchParams.get("to");
      if (to) rows = rows.filter((row) => new Date(row.createdAt) <= new Date(to));
      rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
      return jsonResponse(
        paginate(rows, url.searchParams.get("page"), url.searchParams.get("limit")),
      );
    }

    // Assignments collection
    if (path.endsWith("/inventory/assignments") && method === "GET") {
      if (failed("assignments")) return failure("Unable to load Inventory assignments.");
      let rows = [...scopedAssignments()];
      const itemId = url.searchParams.get("itemId");
      if (itemId) rows = rows.filter((row) => row.item.id === itemId);
      const returnStatus = url.searchParams.get("returnStatus");
      if (returnStatus) rows = rows.filter((row) => row.returnStatus === returnStatus);
      const from = url.searchParams.get("from");
      if (from) rows = rows.filter((row) => new Date(row.assignedAt) >= new Date(from));
      const to = url.searchParams.get("to");
      if (to) rows = rows.filter((row) => new Date(row.assignedAt) <= new Date(to));
      if (!isMember()) {
        const memberId = url.searchParams.get("memberId");
        if (memberId) rows = rows.filter((row) => row.member.id === memberId);
        const teamId = url.searchParams.get("teamId");
        if (teamId) rows = rows.filter((row) => findItem(row.item.id)?.team.id === teamId);
      }
      rows.sort((a, b) => b.assignedAt.localeCompare(a.assignedAt) || b.id.localeCompare(a.id));
      return jsonResponse(
        paginate(rows, url.searchParams.get("page"), url.searchParams.get("limit")),
      );
    }

    // Assign inventory to item
    const assignMatch = path.match(/\/inventory\/items\/([^/]+)\/assignments$/);
    if (assignMatch && method === "POST") {
      if (!isManager()) {
        return errorResponse(
          "You do not have permission to perform this Inventory action.",
          "FORBIDDEN",
          403,
        );
      }
      if (failed("createAssignment")) return failure("Unable to assign Inventory.");
      const item = findItem(decodeURIComponent(assignMatch[1] ?? ""));
      if (!item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      const memberId = typeof body?.memberId === "string" ? body.memberId : "";
      const member = state.members.find((entry) => entry.id === memberId);
      if (!member) {
        return errorResponse("Inventory member was not found.", "INVENTORY_MEMBER_NOT_FOUND", 404);
      }
      const quantity = Number(body?.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return errorResponse("Quantity must be a positive integer.", "VALIDATION_ERROR", 422);
      }
      if (quantity > item.quantity) {
        return errorResponse("Insufficient inventory stock.", "INVENTORY_INSUFFICIENT_STOCK", 409);
      }
      item.quantity -= quantity;
      recomputeItem(item);
      const assignment = makeAssignment({
        id: `asg-created-${state.assignments.length + 1}`,
        item: {
          id: item.id,
          sku: item.sku,
          name: item.name,
          isReturnable: item.isReturnable,
        },
        member: {
          id: member.id,
          name: member.name,
          employeeId: member.employeeId,
          designation: member.designation,
        },
        quantity,
        returnedQuantity: 0,
        remainingQuantity: quantity,
        returnStatus: "OUTSTANDING",
        assignedAt: "2026-12-16T10:00:00.000Z",
        returnedAt: null,
      });
      state.assignments.push(assignment);
      return jsonResponse(assignment);
    }

    // Assignment detail and returns
    const returnMatch = path.match(/\/inventory\/assignments\/([^/]+)\/returns$/);
    if (returnMatch && method === "POST") {
      if (!isManager()) {
        return errorResponse(
          "You do not have permission to perform this Inventory action.",
          "FORBIDDEN",
          403,
        );
      }
      if (failed("returnAssignment")) return failure("Unable to return Inventory.");
      const assignment = findScopedAssignment(decodeURIComponent(returnMatch[1] ?? ""));
      if (!assignment) {
        return errorResponse(
          "Inventory assignment was not found.",
          "INVENTORY_ASSIGNMENT_NOT_FOUND",
          404,
        );
      }
      const quantity = Number(body?.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return errorResponse("Quantity must be a positive integer.", "VALIDATION_ERROR", 422);
      }
      if (quantity > assignment.remainingQuantity) {
        return errorResponse(
          "Return quantity exceeds outstanding quantity.",
          "INVENTORY_RETURN_QUANTITY_EXCEEDS_OUTSTANDING",
          409,
        );
      }
      assignment.returnedQuantity += quantity;
      assignment.remainingQuantity -= quantity;
      const status: InventoryReturnStatus =
        assignment.returnedQuantity === 0
          ? "OUTSTANDING"
          : assignment.returnedQuantity < assignment.quantity
            ? "PARTIALLY_RETURNED"
            : "RETURNED";
      assignment.returnStatus = status;
      assignment.returnedAt = status === "RETURNED" ? "2026-12-16T10:30:00.000Z" : null;
      return jsonResponse(assignment);
    }

    const assignmentMatch = path.match(/\/inventory\/assignments\/([^/]+)$/);
    if (assignmentMatch && method === "GET") {
      if (failed("assignment")) return failure("Unable to load Inventory assignment.");
      const id = decodeURIComponent(assignmentMatch[1] ?? "");
      if (state.missing.assignment) {
        return errorResponse(
          "Inventory assignment was not found.",
          "INVENTORY_ASSIGNMENT_NOT_FOUND",
          404,
        );
      }
      const assignment = findScopedAssignment(id);
      if (!assignment) {
        return errorResponse(
          "Inventory assignment was not found.",
          "INVENTORY_ASSIGNMENT_NOT_FOUND",
          404,
        );
      }
      return jsonResponse(assignment);
    }

    // Categories collection/detail
    if (path.endsWith("/inventory/categories") && method === "GET") {
      if (failed("categories")) return failure("Unable to load Inventory categories.");
      const rows = [...state.categories].sort(
        (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
      );
      return jsonResponse(
        paginate(rows, url.searchParams.get("page"), url.searchParams.get("limit")),
      );
    }
    if (path.endsWith("/inventory/categories") && method === "POST") {
      if (state.viewerRole !== "SUPER_ADMIN") {
        return errorResponse("Only Super Admin can manage inventory categories.", "FORBIDDEN", 403);
      }
      if (failed("createCategory")) return failure("Unable to create Category.");
      const category = makeCategory({
        id: `cat-created-${state.categories.length + 1}`,
        name: typeof body?.name === "string" ? body.name : "New Category",
        description: typeof body?.description === "string" ? body.description : null,
        isActive: true,
      });
      state.categories.push(category);
      return jsonResponse(category, 201);
    }
    const categoryMatch = path.match(/\/inventory\/categories\/([^/]+)$/);
    if (categoryMatch && method === "GET") {
      if (failed("category")) return failure("Unable to load Inventory category.");
      const id = decodeURIComponent(categoryMatch[1] ?? "");
      if (state.missing.category) {
        return errorResponse(
          "Inventory category was not found.",
          "INVENTORY_CATEGORY_NOT_FOUND",
          404,
        );
      }
      const category = state.categories.find((entry) => entry.id === id);
      if (!category) {
        return errorResponse(
          "Inventory category was not found.",
          "INVENTORY_CATEGORY_NOT_FOUND",
          404,
        );
      }
      return jsonResponse(category);
    }
    if (categoryMatch && method === "PATCH") {
      if (state.viewerRole !== "SUPER_ADMIN") {
        return errorResponse("Only Super Admin can manage inventory categories.", "FORBIDDEN", 403);
      }
      if (failed("updateCategory")) return failure("Unable to update Category.");
      const id = decodeURIComponent(categoryMatch[1] ?? "");
      const category = state.categories.find((entry) => entry.id === id);
      if (!category) {
        return errorResponse(
          "Inventory category was not found.",
          "INVENTORY_CATEGORY_NOT_FOUND",
          404,
        );
      }
      if (typeof body?.name === "string") category.name = body.name;
      if (body && "description" in body) {
        category.description = typeof body.description === "string" ? body.description : null;
      }
      if (typeof body?.isActive === "boolean") category.isActive = body.isActive;
      category.updatedAt = "2026-12-16T10:00:00.000Z";
      return jsonResponse(category);
    }

    // Items collection/create
    if (path.endsWith("/inventory/items") && method === "POST") {
      if (failed("createItem")) return failure("Unable to create Inventory item.");
      const teamId = typeof body?.teamId === "string" ? body.teamId : "";
      const team = state.teams.find((entry) => entry.id === teamId);
      if (!team) {
        return errorResponse("Team was not found.", "RESOURCE_NOT_FOUND", 404);
      }
      const categoryId = typeof body?.categoryId === "string" ? body.categoryId : "";
      const category = categoryId
        ? (state.categories.find((entry) => entry.id === categoryId) ?? null)
        : null;
      const openingQuantity = typeof body?.openingQuantity === "number" ? body.openingQuantity : 0;
      const lowStockThreshold =
        typeof body?.lowStockThreshold === "number" ? body.lowStockThreshold : null;
      const item = makeItem({
        id: `item-created-${state.items.length + 1}`,
        team: { id: team.id, name: team.name },
        category: category ? { id: category.id, name: category.name } : null,
        sku: typeof body?.sku === "string" ? body.sku : "SKU-NEW",
        name: typeof body?.name === "string" ? body.name : "New Item",
        description: typeof body?.description === "string" ? body.description : null,
        quantity: openingQuantity,
        lowStockThreshold,
        isReturnable: body?.isReturnable === true,
        isActive: true,
        isOutOfStock: openingQuantity === 0,
      });
      if (lowStockThreshold !== null) {
        item.isLowStock = openingQuantity > 0 && openingQuantity <= lowStockThreshold;
      }
      state.items.push(item);
      return jsonResponse(item, 201);
    }
    if (path.endsWith("/inventory/items") && method === "GET") {
      if (failed("items")) return failure("Unable to load Inventory items.");
      return jsonResponse(
        paginate(state.items, url.searchParams.get("page"), url.searchParams.get("limit")),
      );
    }

    // Stock operations
    const stockInMatch = path.match(/\/inventory\/items\/([^/]+)\/stock-in$/);
    if (stockInMatch && method === "POST") {
      if (failed("stockIn")) return failure("Unable to stock in.");
      const item = findItem(decodeURIComponent(stockInMatch[1] ?? ""));
      if (!item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      const quantity = Number(body?.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return errorResponse("Quantity must be a positive integer.", "VALIDATION_ERROR", 422);
      }
      item.quantity += quantity;
      recomputeItem(item);
      item.updatedAt = "2026-12-16T10:00:00.000Z";
      return jsonResponse(item);
    }
    const stockOutMatch = path.match(/\/inventory\/items\/([^/]+)\/stock-out$/);
    if (stockOutMatch && method === "POST") {
      if (failed("stockOut")) return failure("Unable to stock out.");
      const item = findItem(decodeURIComponent(stockOutMatch[1] ?? ""));
      if (!item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      if (item.isReturnable) {
        return errorResponse(
          "Returnable inventory items must use the assignment flow.",
          "INVENTORY_RETURNABLE_ITEM_REQUIRES_ASSIGNMENT",
          409,
        );
      }
      const quantity = Number(body?.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return errorResponse("Quantity must be a positive integer.", "VALIDATION_ERROR", 422);
      }
      if (quantity > item.quantity) {
        return errorResponse("Insufficient inventory stock.", "INVENTORY_INSUFFICIENT_STOCK", 409);
      }
      item.quantity -= quantity;
      recomputeItem(item);
      item.updatedAt = "2026-12-16T10:00:00.000Z";
      return jsonResponse(item);
    }
    const adjustmentMatch = path.match(/\/inventory\/items\/([^/]+)\/adjustments$/);
    if (adjustmentMatch && method === "POST") {
      if (failed("adjustment")) return failure("Unable to adjust Inventory.");
      const item = findItem(decodeURIComponent(adjustmentMatch[1] ?? ""));
      if (!item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      const quantity = Number(body?.quantity);
      const direction = body?.direction as InventoryAdjustmentDirection | undefined;
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return errorResponse("Quantity must be a positive integer.", "VALIDATION_ERROR", 422);
      }
      if (direction === "DECREASE" && quantity > item.quantity) {
        return errorResponse("Insufficient inventory stock.", "INVENTORY_INSUFFICIENT_STOCK", 409);
      }
      item.quantity =
        direction === "DECREASE" ? item.quantity - quantity : item.quantity + quantity;
      recomputeItem(item);
      item.updatedAt = "2026-12-16T10:00:00.000Z";
      return jsonResponse(item);
    }

    const itemMatch = path.match(/\/inventory\/items\/([^/]+)$/);
    if (itemMatch && method === "GET") {
      if (failed("item")) return failure("Unable to load Inventory item.");
      const id = decodeURIComponent(itemMatch[1] ?? "");
      if (state.missing.item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      const item = findItem(id);
      if (!item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      return jsonResponse(item);
    }
    if (itemMatch && method === "PATCH") {
      if (failed("updateItem")) return failure("Unable to update Inventory item.");
      const id = decodeURIComponent(itemMatch[1] ?? "");
      const item = findItem(id);
      if (!item) {
        return errorResponse("Inventory item was not found.", "INVENTORY_ITEM_NOT_FOUND", 404);
      }
      if (typeof body?.name === "string") item.name = body.name;
      if (body && "description" in body) {
        item.description = typeof body.description === "string" ? body.description : null;
      }
      if (body && "categoryId" in body) {
        const categoryId = typeof body.categoryId === "string" ? body.categoryId : null;
        const category = categoryId
          ? (state.categories.find((entry) => entry.id === categoryId) ?? null)
          : null;
        item.category = category ? { id: category.id, name: category.name } : null;
      }
      if (body && "lowStockThreshold" in body) {
        item.lowStockThreshold =
          typeof body.lowStockThreshold === "number" ? body.lowStockThreshold : null;
      }
      if (typeof body?.isReturnable === "boolean") item.isReturnable = body.isReturnable;
      if (typeof body?.isActive === "boolean") item.isActive = body.isActive;
      recomputeItem(item);
      item.updatedAt = "2026-12-16T10:00:00.000Z";
      return jsonResponse(item);
    }

    return errorResponse(`Unmatched test route ${method} ${path}`, "RESOURCE_NOT_FOUND", 404);
  });

  return state;
};
