"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useTeams } from "@/features/teams/hooks/use-teams";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import { useInventoryAssignments } from "../../hooks/use-inventory-assignments";
import { useInventoryCategories } from "../../hooks/use-inventory-categories";
import { useInventoryItems } from "../../hooks/use-inventory-items";
import { useInventoryLowStock } from "../../hooks/use-inventory-low-stock";
import { useInventorySummary } from "../../hooks/use-inventory-summary";
import type {
  InventoryBooleanFilter,
  InventoryItem,
  InventoryItemFilterState,
  InventoryReturnStatus,
  InventorySummary,
} from "../../types/inventory.types";
import {
  formatInventoryNumber,
  formatReturnStatus,
  getStockLevelLabel,
} from "../../utils/inventory-display";
import { getInventoryErrorMessage } from "../../utils/inventory-errors";
import {
  AlertTriangleIcon,
  ArchiveIcon,
  ArrowRightIcon,
  BellAlertIcon,
  BoxIcon,
  CARD_CLASS,
  CheckCircleIcon,
  ChevronRightIcon,
  COMPACT_APPLY_BUTTON_CLASS,
  COMPACT_SECONDARY_BUTTON_CLASS,
  FILTER_INPUT_CLASS,
  FOCUS_RING,
  HEADER_ICON_BUTTON_CLASS,
  HistoryIcon,
  ICON_BUTTON_CLASS,
  InventoryItemGlyph,
  InventoryPagination,
  KPI_TILE_STYLES,
  PlusIcon,
  PRIMARY_BUTTON_CLASS,
  RefreshIcon,
  SearchIcon,
  SECONDARY_BUTTON_CLASS,
  SelectControl,
  StatusChip,
  TagIcon,
  TeamIcon,
  UsersIcon,
  XCircleIcon,
  type StatusTone,
} from "./InventoryLandingParts";

const RETURN_STATUSES: InventoryReturnStatus[] = ["OUTSTANDING", "PARTIALLY_RETURNED", "RETURNED"];

const RETURN_STATUS_TONE: Record<InventoryReturnStatus, StatusTone> = {
  OUTSTANDING: "caution",
  PARTIALLY_RETURNED: "brand",
  RETURNED: "positive",
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];

interface KpiDefinition {
  key: string;
  label: string;
  value: number;
  hint: string;
  tone: StatusTone;
  icon: ReactNode;
  emphasise?: boolean;
}

const buildKpis = (summary: InventorySummary): KpiDefinition[] => [
  {
    key: "active",
    label: "Active Items",
    value: summary.activeItemCount,
    hint: "Operational & ready",
    tone: "brand",
    icon: <BoxIcon size={19} />,
    emphasise: true,
  },
  {
    key: "inactive",
    label: "Inactive Items",
    value: summary.inactiveItemCount,
    hint: "Archived or disabled",
    tone: "neutral",
    icon: <ArchiveIcon size={19} />,
  },
  {
    key: "low-stock",
    label: "Low Stock",
    value: summary.lowStockItemCount,
    hint: "Needs replenishment",
    tone: "caution",
    icon: <AlertTriangleIcon size={19} />,
  },
  {
    key: "out-of-stock",
    label: "Out of Stock",
    value: summary.outOfStockItemCount,
    hint: "Zero quantity remaining",
    tone: "critical",
    icon: <XCircleIcon size={19} />,
  },
  {
    key: "assignments",
    label: "Assignments",
    value: summary.outstandingAssignmentCount,
    hint: "Active in custody",
    tone: "positive",
    icon: <UsersIcon size={19} />,
  },
];

const StockStatusChip = ({
  item,
}: {
  item: Pick<InventoryItem, "isOutOfStock" | "isLowStock">;
}) => {
  const label = getStockLevelLabel(item);
  if (item.isOutOfStock) {
    return (
      <StatusChip tone="critical" icon={<XCircleIcon size={12} />}>
        {label}
      </StatusChip>
    );
  }
  if (item.isLowStock) {
    return (
      <StatusChip tone="caution" icon={<AlertTriangleIcon size={12} />}>
        {label}
      </StatusChip>
    );
  }
  return (
    <StatusChip tone="positive" icon={<CheckCircleIcon size={12} />}>
      {label}
    </StatusChip>
  );
};

const InventorySummarySection = ({ hook }: { hook: ReturnType<typeof useInventorySummary> }) => {
  const { summary, loading, error, refresh } = hook;
  const showSkeleton = loading && !summary;
  const kpis = summary ? buildKpis(summary) : [];

  return (
    <section
      aria-labelledby="inventory-summary-heading"
      aria-busy={loading || undefined}
      className="flex min-w-0 flex-col"
    >
      <h2 id="inventory-summary-heading" className="sr-only">
        Inventory summary
      </h2>
      <span className="sr-only" role="status" aria-live="polite">
        {loading ? "Loading inventory summary..." : ""}
      </span>

      {error && !loading && (
        <div
          role="alert"
          className={`${CARD_CLASS} flex flex-col items-center gap-2 px-4 py-5 text-center`}
        >
          <p className="text-[12.5px] font-medium text-ink">{getInventoryErrorMessage(error)}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className={COMPACT_SECONDARY_BUTTON_CLASS}
          >
            Try again
          </button>
        </div>
      )}

      {showSkeleton && (
        <div aria-hidden="true" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((card) => (
            <div
              key={card}
              className={`${CARD_CLASS} flex min-h-[96px] items-center gap-3 p-3.5 ${
                card === 4 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <span className="size-10 shrink-0 animate-pulse rounded-[11px] bg-subtle motion-reduce:animate-none" />
              <div className="min-w-0 flex-1">
                <span className="block h-2.5 w-2/3 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
                <span className="mt-2 block h-5 w-1/2 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
                <span className="mt-1.5 block h-2 w-3/4 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      )}

      {summary && !error && (
        <div
          aria-busy={loading || undefined}
          className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
        >
          {kpis.map((kpi, index) => (
            <div
              key={kpi.key}
              data-inventory-kpi={kpi.key}
              className={`${CARD_CLASS} flex min-h-[96px] min-w-0 items-center gap-3 p-3.5 ${
                kpi.emphasise ? "border-brand/30" : ""
              } ${index === 4 ? "col-span-2 sm:col-span-1" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`flex size-10 shrink-0 items-center justify-center rounded-[11px] border ${KPI_TILE_STYLES[kpi.tone]}`}
              >
                {kpi.icon}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] leading-tight font-medium text-ink-secondary">
                  {kpi.label}
                </p>
                <p
                  data-inventory-kpi-value={kpi.key}
                  className="mt-1 text-[1.55rem] leading-none font-bold tracking-tight text-ink tabular-nums"
                >
                  {formatInventoryNumber(kpi.value)}
                </p>
                <p className="mt-1 text-[10.5px] leading-tight text-ink-muted">{kpi.hint}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

const ItemFilters = ({ hook }: { hook: ReturnType<typeof useInventoryItems> }) => {
  const { categories, loading: categoriesLoading } = useInventoryCategories(1, 100);
  const { teams, loading: teamsLoading } = useTeams(1, 100);
  const filters = hook.draftFilters;
  const update = (patch: Partial<InventoryItemFilterState>) =>
    hook.setDraftFilters({ ...filters, ...patch });

  const hasSelectedCategory = categories.some((category) => category.id === filters.categoryId);
  const hasSelectedTeam = teams.some((team) => team.id === filters.teamId);

  return (
    <form
      aria-label="Inventory filters"
      aria-busy={categoriesLoading || teamsLoading || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        hook.applyFilters();
      }}
      className="flex min-w-0 flex-wrap items-center gap-1.5"
    >
      <div className="relative min-w-[150px] flex-[1.6_1_170px]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 flex -translate-y-1/2 items-center text-ink-muted"
        >
          <SearchIcon size={14} />
        </span>
        <input
          type="search"
          aria-label="Search inventory items"
          placeholder="Search item name or SKU..."
          maxLength={180}
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
          className={`${FILTER_INPUT_CLASS} pl-8`}
        />
      </div>

      <SelectControl
        ariaLabel="Filter by category"
        value={filters.categoryId}
        onChange={(value) => update({ categoryId: value })}
        icon={<TagIcon size={13} />}
        className="min-w-[116px] flex-[1_1_120px]"
      >
        <option value="">All categories</option>
        {filters.categoryId && !hasSelectedCategory && !categoriesLoading && (
          <option value={filters.categoryId}>{filters.categoryId}</option>
        )}
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
            {!category.isActive ? " (inactive)" : ""}
          </option>
        ))}
      </SelectControl>

      <SelectControl
        ariaLabel="Filter by team"
        value={filters.teamId}
        onChange={(value) => update({ teamId: value })}
        icon={<TeamIcon size={13} />}
        className="min-w-[104px] flex-[1_1_112px]"
      >
        <option value="">All teams</option>
        {filters.teamId && !hasSelectedTeam && !teamsLoading && (
          <option value={filters.teamId}>{filters.teamId}</option>
        )}
        {teams.map((team) => (
          <option key={team.id} value={team.id}>
            {team.name}
          </option>
        ))}
      </SelectControl>

      <SelectControl
        ariaLabel="Filter by item status"
        value={filters.isActive}
        onChange={(value) => update({ isActive: value as InventoryBooleanFilter })}
        icon={<CheckCircleIcon size={13} />}
        className="min-w-[110px] flex-[1_1_116px]"
      >
        <option value="ALL">All statuses</option>
        <option value="TRUE">Active only</option>
        <option value="FALSE">Inactive only</option>
      </SelectControl>

      <SelectControl
        ariaLabel="Filter by type"
        value={filters.isReturnable}
        onChange={(value) => update({ isReturnable: value as InventoryBooleanFilter })}
        icon={<BoxIcon size={13} />}
        className="min-w-[102px] flex-[1_1_108px]"
      >
        <option value="ALL">All types</option>
        <option value="TRUE">Returnable</option>
        <option value="FALSE">Consumable</option>
      </SelectControl>

      <SelectControl
        ariaLabel="Filter by stock level"
        value={filters.lowStockOnly ? "LOW" : "ALL"}
        onChange={(value) => update({ lowStockOnly: value === "LOW" })}
        icon={<AlertTriangleIcon size={13} />}
        className="min-w-[124px] flex-[1.1_1_132px]"
      >
        <option value="ALL">All stock</option>
        <option value="LOW">Low stock only</option>
      </SelectControl>

      <div className="ml-auto flex items-center gap-1.5">
        <button type="submit" aria-label="Apply filters" className={COMPACT_APPLY_BUTTON_CLASS}>
          Apply
        </button>
        <button
          type="button"
          onClick={hook.resetFilters}
          className={COMPACT_SECONDARY_BUTTON_CLASS}
        >
          Reset
        </button>
        <button
          type="button"
          aria-label="Refresh inventory items"
          title="Refresh inventory items"
          onClick={() => void hook.refresh()}
          disabled={hook.loading}
          className={ICON_BUTTON_CLASS}
        >
          <RefreshIcon size={14} />
        </button>
      </div>
    </form>
  );
};

const ItemTableSkeleton = () => (
  <div role="status" aria-live="polite" className="px-3.5 py-2">
    <span className="sr-only">Loading inventory items...</span>
    {[0, 1, 2, 3, 4, 5].map((row) => (
      <div
        key={row}
        aria-hidden="true"
        className="flex animate-pulse items-center gap-3 border-b border-line-subtle py-3 last:border-b-0 motion-reduce:animate-none"
      >
        <span className="size-9 shrink-0 rounded-[10px] bg-subtle" />
        <span className="h-3 w-1/4 rounded bg-subtle" />
        <span className="ml-auto h-3 w-1/6 rounded bg-subtle" />
        <span className="h-5 w-16 rounded-full bg-subtle" />
      </div>
    ))}
  </div>
);

const RowsPerPageControl = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) => (
  <div className="flex items-center gap-2">
    <span className="text-[11.5px] text-ink-secondary">Rows per page</span>
    <SelectControl
      ariaLabel="Rows per page"
      value={String(value)}
      onChange={(next) => onChange(Number(next))}
      className="w-[68px]"
    >
      {PAGE_SIZE_OPTIONS.map((size) => (
        <option key={size} value={size}>
          {size}
        </option>
      ))}
    </SelectControl>
  </div>
);

const ItemTable = ({ hook }: { hook: ReturnType<typeof useInventoryItems> }) => {
  const { items, meta, limit, loading, error, setPage, setLimit, refresh, resetFilters } = hook;
  const showInitialLoading = loading && items.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && items.length === 0;
  const showItems = !showError && items.length > 0;

  return (
    <section
      aria-label="Inventory items"
      aria-busy={loading || undefined}
      className={`${CARD_CLASS} flex min-w-0 flex-1 flex-col overflow-hidden`}
    >
      {showInitialLoading && <ItemTableSkeleton />}

      {showError && (
        <div role="alert" className="flex flex-col items-center gap-2.5 px-5 py-9 text-center">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-subtle text-ink-muted"
          >
            <AlertTriangleIcon size={18} />
          </span>
          <p className="max-w-[60ch] text-[12.5px] font-medium text-ink">
            {getInventoryErrorMessage(error)}
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            className={COMPACT_SECONDARY_BUTTON_CLASS}
          >
            Try again
          </button>
        </div>
      )}

      {showEmpty && (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-subtle text-ink-muted"
          >
            <BoxIcon size={20} />
          </span>
          <h2 className="text-[13px] font-semibold text-ink">No Inventory Items</h2>
          <p className="max-w-[50ch] text-[12px] leading-relaxed text-ink-secondary">
            No Items match this Inventory view.
          </p>
          <button type="button" onClick={resetFilters} className={COMPACT_SECONDARY_BUTTON_CLASS}>
            Reset filters
          </button>
        </div>
      )}

      {showItems && (
        <>
          <div className="flex-1 overflow-x-auto">
            <table
              className={`w-full min-w-[1000px] table-fixed border-collapse text-left transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              <caption className="sr-only">Inventory items</caption>
              <colgroup>
                <col />
                <col className="w-[98px]" />
                <col className="w-[112px]" />
                <col className="w-[120px]" />
                <col className="w-[56px]" />
                <col className="w-[66px]" />
                <col className="w-[116px]" />
                <col className="w-[96px]" />
                <col className="w-[88px]" />
                <col className="w-[48px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-line bg-subtle">
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Item Name
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    SKU
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Category
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Team
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Stock on Hand
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Reorder Level
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Stock Status
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Type
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Updated
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    data-inventory-row={item.id}
                    className="transition-colors hover:bg-hover"
                  >
                    <td className="px-2 py-1.5 align-middle">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-subtle text-ink-secondary"
                        >
                          <InventoryItemGlyph
                            name={item.name}
                            categoryName={item.category?.name}
                            size={16}
                          />
                        </span>
                        <div className="min-w-0">
                          <p
                            className="truncate text-[12.5px] leading-4 font-semibold text-ink"
                            title={item.name}
                          >
                            {item.name}
                          </p>
                          <p
                            className="mt-0.5 truncate text-[10.5px] leading-4 text-ink-muted"
                            title={item.description ?? undefined}
                          >
                            {item.description?.trim() || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <span
                        className="block truncate font-mono text-[11px] font-medium text-ink-secondary"
                        title={item.sku}
                      >
                        {item.sku}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      {item.category ? (
                        <span
                          className="inline-flex max-w-full rounded-md border border-line bg-subtle px-1.5 py-0.5 text-[10.5px] leading-4 font-medium text-ink-secondary"
                          title={item.category.name}
                        >
                          <span className="truncate">{item.category.name}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-muted">Uncategorized</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <span
                        className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-ink-secondary"
                        title={item.team.name}
                      >
                        <TeamIcon size={12} className="shrink-0 text-ink-muted" />
                        <span className="truncate">{item.team.name}</span>
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right align-middle text-[12.5px] font-semibold text-ink tabular-nums">
                      {formatInventoryNumber(item.quantity)}
                    </td>
                    <td className="px-2 py-1.5 text-right align-middle text-[12px] text-ink-secondary tabular-nums">
                      {item.lowStockThreshold !== null
                        ? formatInventoryNumber(item.lowStockThreshold)
                        : "—"}
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <div className="flex flex-wrap items-center gap-1">
                        <StockStatusChip item={item} />
                        {!item.isActive && <StatusChip tone="neutral">Inactive</StatusChip>}
                      </div>
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <StatusChip tone={item.isReturnable ? "brand" : "neutral"}>
                        {item.isReturnable ? "Returnable" : "Consumable"}
                      </StatusChip>
                    </td>
                    <td className="px-2 py-1.5 align-middle">
                      <span
                        className="block truncate text-[11px] text-ink-muted"
                        title={formatDisplayDate(item.updatedAt)}
                      >
                        {formatDisplayDate(item.updatedAt)}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right align-middle">
                      <Link
                        href={`/inventory/items/${item.id}`}
                        aria-label={`View ${item.name}`}
                        title="View item"
                        className={`inline-flex size-8 items-center justify-center rounded-lg border border-line bg-elevated text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand ${FOCUS_RING}`}
                      >
                        <ChevronRightIcon size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <InventoryPagination
            meta={meta}
            onPageChange={setPage}
            disabled={loading}
            itemLabel="items"
            pageSizeControl={<RowsPerPageControl value={limit} onChange={setLimit} />}
          />
        </>
      )}
    </section>
  );
};

const LowStockAlertsCard = ({
  hook,
  onViewAll,
}: {
  hook: ReturnType<typeof useInventoryLowStock>;
  onViewAll: () => void;
}) => {
  const { items, loading, error, refresh } = hook;
  const showInitialLoading = loading && items.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && items.length === 0;
  const showRows = !error && items.length > 0;

  return (
    <section
      aria-labelledby="low-stock-alerts-heading"
      aria-busy={loading || undefined}
      className={`${CARD_CLASS} flex min-w-0 flex-col p-4 xl:flex-1`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-critical/20 bg-critical/10 text-critical"
          >
            <BellAlertIcon size={16} />
          </span>
          <div className="min-w-0">
            <h2 id="low-stock-alerts-heading" className="text-[13px] font-semibold text-ink">
              Low-Stock Alerts
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
              Active items at or below reorder level
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-1.5 text-[11px] font-semibold text-ink-secondary transition-colors hover:bg-hover hover:text-ink ${FOCUS_RING}`}
        >
          View all
          <ArrowRightIcon size={12} />
        </button>
      </div>

      {showInitialLoading && (
        <div role="status" aria-live="polite" className="mt-3 space-y-2">
          <span className="sr-only">Loading low-stock alerts...</span>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              aria-hidden="true"
              className="flex animate-pulse items-center gap-2.5 py-1 motion-reduce:animate-none"
            >
              <span className="size-8 shrink-0 rounded-lg bg-subtle" />
              <div className="min-w-0 flex-1">
                <span className="block h-2.5 w-3/5 rounded bg-subtle" />
                <span className="mt-1.5 block h-2 w-2/5 rounded bg-subtle" />
              </div>
              <span className="h-4 w-12 rounded-full bg-subtle" />
            </div>
          ))}
        </div>
      )}

      {showError && (
        <div
          role="alert"
          className="mt-3 flex flex-col items-start gap-2 rounded-xl border border-line bg-subtle px-3 py-3"
        >
          <p className="text-[11.5px] font-medium text-ink">{getInventoryErrorMessage(error)}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className={COMPACT_SECONDARY_BUTTON_CLASS}
          >
            Try again
          </button>
        </div>
      )}

      {showEmpty && (
        <div className="mt-3 rounded-xl border border-line-subtle bg-subtle px-3 py-5 text-center">
          <p className="text-[12px] font-semibold text-ink">No low-stock items</p>
          <p className="mt-1 text-[11px] leading-snug text-ink-secondary">
            All active items are above their reorder level.
          </p>
        </div>
      )}

      {showRows && (
        <ul className="mt-2 divide-y divide-line-subtle">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/inventory/items/${item.id}`}
                aria-label={`View low-stock item ${item.name}`}
                className={`-mx-1.5 flex items-center gap-2.5 rounded-[10px] px-1.5 py-2 transition-colors hover:bg-hover ${FOCUS_RING}`}
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-subtle text-ink-secondary"
                >
                  <InventoryItemGlyph
                    name={item.name}
                    categoryName={item.category?.name}
                    size={15}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-[12px] font-semibold text-ink"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-ink-muted">
                    {item.sku} · {item.team.name}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-[10.5px] leading-none font-medium text-ink-secondary tabular-nums">
                    {formatInventoryNumber(item.quantity)} /{" "}
                    {item.lowStockThreshold !== null
                      ? formatInventoryNumber(item.lowStockThreshold)
                      : "—"}
                  </span>
                  <StockStatusChip item={item} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const StockStatusGuideCard = () => (
  <section
    aria-labelledby="stock-status-guide-heading"
    className={`${CARD_CLASS} flex min-w-0 flex-col p-4 xl:flex-1`}
  >
    <div className="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-subtle text-ink-secondary"
      >
        <TagIcon size={15} />
      </span>
      <div className="min-w-0">
        <h2 id="stock-status-guide-heading" className="text-[13px] font-semibold text-ink">
          Stock Status Guide
        </h2>
        <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
          Derived from quantity and reorder level
        </p>
      </div>
    </div>
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <StatusChip tone="positive" icon={<CheckCircleIcon size={12} />}>
          In Stock
        </StatusChip>
        <span className="text-right text-[11px] text-ink-secondary">Above reorder level</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <StatusChip tone="caution" icon={<AlertTriangleIcon size={12} />}>
          Low Stock
        </StatusChip>
        <span className="text-right text-[11px] text-ink-secondary">At or below reorder level</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <StatusChip tone="critical" icon={<XCircleIcon size={12} />}>
          Out of Stock
        </StatusChip>
        <span className="text-right text-[11px] text-ink-secondary">Zero units available</span>
      </div>
    </div>
    <p className="mt-3 border-t border-line-subtle pt-3 text-[10.5px] leading-relaxed text-ink-muted">
      Returnable items move through Assignment and Return. Consumables move through Stock Out.
    </p>
  </section>
);

const ManagerInventoryView = ({ viewer }: { viewer: OperixViewer }) => {
  const summaryHook = useInventorySummary(viewer);
  const itemHook = useInventoryItems(viewer, 1, 10);
  const lowStockHook = useInventoryLowStock(viewer, 5);

  return (
    <div className="flex min-h-[calc(100dvh-90px)] w-full min-w-0 flex-col gap-3.5">
      <header className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink">
              Inventory
            </h1>
            <BoxIcon size={21} className="shrink-0 text-brand" />
          </div>
          <p className="mt-1 max-w-[70ch] text-[12.5px] text-pretty text-ink-secondary">
            Manage available stock, returnable assignments, returns, and the immutable ledger.
          </p>
        </div>
        <nav aria-label="Inventory sections" className="flex flex-wrap items-center gap-2">
          <Link href="/inventory/items/new" className={PRIMARY_BUTTON_CLASS}>
            <PlusIcon size={14} />
            Add Item
          </Link>
          <Link href="/inventory/categories" className={SECONDARY_BUTTON_CLASS}>
            <TagIcon size={14} className="text-ink-muted" />
            Categories
          </Link>
          <Link href="/inventory/assignments" className={SECONDARY_BUTTON_CLASS}>
            <UsersIcon size={14} className="text-ink-muted" />
            Assignments
          </Link>
          <Link href="/inventory/transactions" className={SECONDARY_BUTTON_CLASS}>
            <HistoryIcon size={14} className="text-ink-muted" />
            Transactions
          </Link>
          <button
            type="button"
            aria-label="Refresh summary"
            title="Refresh summary"
            onClick={() => void summaryHook.refresh()}
            disabled={summaryHook.loading}
            className={HEADER_ICON_BUTTON_CLASS}
          >
            <RefreshIcon
              size={15}
              className={summaryHook.loading ? "animate-spin motion-reduce:animate-none" : ""}
            />
          </button>
        </nav>
      </header>

      <InventorySummarySection hook={summaryHook} />

      <div className="flex min-w-0 flex-1 flex-col gap-4 xl:flex-row xl:items-stretch">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <ItemFilters hook={itemHook} />
          <ItemTable hook={itemHook} />
        </div>
        <aside
          aria-label="Inventory insights"
          className="grid min-w-0 gap-3 md:grid-cols-2 xl:flex xl:w-[300px] xl:shrink-0 xl:flex-col"
        >
          <LowStockAlertsCard
            hook={lowStockHook}
            onViewAll={() =>
              itemHook.applyFilters({
                ...itemHook.draftFilters,
                lowStockOnly: true,
                isActive: "TRUE",
              })
            }
          />
          <StockStatusGuideCard />
        </aside>
      </div>
    </div>
  );
};

const MemberAssignmentFilters = ({
  hook,
}: {
  hook: ReturnType<typeof useInventoryAssignments>;
}) => {
  const filters = hook.draftFilters;
  const update = (patch: Partial<typeof filters>) => hook.setDraftFilters({ ...filters, ...patch });

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <form
        aria-label="Assignment filters"
        onSubmit={(event) => {
          event.preventDefault();
          hook.applyFilters();
        }}
        className="flex min-w-0 flex-wrap items-end gap-2"
      >
        <label className="flex min-w-[150px] flex-[1.3_1_190px] flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-secondary">Item ID</span>
          <input
            aria-label="Filter by item ID"
            placeholder="Filter by Item ID..."
            value={filters.itemId}
            onChange={(event) => update({ itemId: event.target.value })}
            className={FILTER_INPUT_CLASS}
          />
        </label>
        <div className="flex min-w-[140px] flex-[1_1_160px] flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-secondary">Return Status</span>
          <SelectControl
            ariaLabel="Filter by return status"
            value={filters.returnStatus}
            onChange={(value) => update({ returnStatus: value as InventoryReturnStatus | "ALL" })}
          >
            <option value="ALL">All statuses</option>
            {RETURN_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatReturnStatus(status)}
              </option>
            ))}
          </SelectControl>
        </div>
        <label className="flex min-w-[146px] flex-[1_1_170px] flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-secondary">From</span>
          <input
            type="datetime-local"
            aria-label="Filter from date"
            value={filters.from}
            onChange={(event) => update({ from: event.target.value })}
            className={FILTER_INPUT_CLASS}
          />
        </label>
        <label className="flex min-w-[146px] flex-[1_1_170px] flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-secondary">To</span>
          <input
            type="datetime-local"
            aria-label="Filter to date"
            value={filters.to}
            onChange={(event) => update({ to: event.target.value })}
            className={FILTER_INPUT_CLASS}
          />
        </label>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="submit" aria-label="Apply filters" className={COMPACT_APPLY_BUTTON_CLASS}>
            Apply
          </button>
          <button
            type="button"
            onClick={hook.resetFilters}
            className={COMPACT_SECONDARY_BUTTON_CLASS}
          >
            Reset
          </button>
        </div>
      </form>
      {hook.filterError && (
        <p role="alert" className="text-[11.5px] font-medium text-critical">
          {hook.filterError}
        </p>
      )}
    </div>
  );
};

const AssignmentTableSkeleton = () => (
  <div role="status" aria-live="polite" className="px-3.5 py-2">
    <span className="sr-only">Loading assignments...</span>
    {[0, 1, 2, 3, 4].map((row) => (
      <div
        key={row}
        aria-hidden="true"
        className="flex animate-pulse items-center gap-3 border-b border-line-subtle py-3 last:border-b-0 motion-reduce:animate-none"
      >
        <span className="size-8 shrink-0 rounded-lg bg-subtle" />
        <span className="h-3 w-1/4 rounded bg-subtle" />
        <span className="ml-auto h-3 w-1/6 rounded bg-subtle" />
        <span className="h-5 w-16 rounded-full bg-subtle" />
      </div>
    ))}
  </div>
);

const MemberAssignmentsTable = ({ hook }: { hook: ReturnType<typeof useInventoryAssignments> }) => {
  const { assignments, meta, loading, error, setPage, refresh, resetFilters } = hook;
  const showInitialLoading = loading && assignments.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && assignments.length === 0;
  const showRows = !showError && assignments.length > 0;

  return (
    <section
      aria-label="My inventory assignments"
      aria-busy={loading || undefined}
      className={`${CARD_CLASS} min-w-0 overflow-hidden`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold text-ink">My Assignments</h2>
          {assignments.length > 0 && (
            <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary tabular-nums">
              {formatInventoryNumber(meta.total ?? assignments.length)} Assignments
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label="Refresh assignments"
          onClick={() => void refresh()}
          disabled={loading}
          className={COMPACT_SECONDARY_BUTTON_CLASS}
        >
          <RefreshIcon size={13} />
          Refresh
        </button>
      </div>

      {showInitialLoading && <AssignmentTableSkeleton />}

      {showError && (
        <div role="alert" className="flex flex-col items-center gap-2.5 px-5 py-9 text-center">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-subtle text-ink-muted"
          >
            <AlertTriangleIcon size={18} />
          </span>
          <p className="max-w-[60ch] text-[12.5px] font-medium text-ink">
            {getInventoryErrorMessage(error)}
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            className={COMPACT_SECONDARY_BUTTON_CLASS}
          >
            Try again
          </button>
        </div>
      )}

      {showEmpty && (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-subtle text-ink-muted"
          >
            <BoxIcon size={20} />
          </span>
          <h2 className="text-[13px] font-semibold text-ink">No Assignments</h2>
          <p className="max-w-[50ch] text-[12px] leading-relaxed text-ink-secondary">
            No Inventory Assignments match this view.
          </p>
          <button type="button" onClick={resetFilters} className={COMPACT_SECONDARY_BUTTON_CLASS}>
            Reset filters
          </button>
        </div>
      )}

      {showRows && (
        <>
          <div className="overflow-x-auto">
            <table
              className={`w-full min-w-[920px] table-fixed border-collapse text-left transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              <caption className="sr-only">My inventory assignments</caption>
              <colgroup>
                <col />
                <col className="w-[170px]" />
                <col className="w-[70px]" />
                <col className="w-[72px]" />
                <col className="w-[78px]" />
                <col className="w-[140px]" />
                <col className="w-[110px]" />
                <col className="w-[56px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-line bg-subtle">
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Item
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Member
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Assigned
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Returned
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Remaining
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Assigned At
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-[11px] leading-tight font-semibold text-ink-secondary"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {assignments.map((assignment) => (
                  <tr
                    key={assignment.id}
                    data-assignment-row={assignment.id}
                    className="transition-colors hover:bg-hover"
                  >
                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-subtle text-ink-secondary"
                        >
                          <InventoryItemGlyph name={assignment.item.name} size={15} />
                        </span>
                        <div className="min-w-0">
                          <p
                            className="truncate text-[12.5px] font-semibold text-ink"
                            title={assignment.item.name}
                          >
                            {assignment.item.name}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10.5px] text-ink-muted">
                            {assignment.item.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <p
                        className="truncate text-[12px] font-medium text-ink"
                        title={assignment.member.name}
                      >
                        {assignment.member.name}
                      </p>
                      <p className="mt-0.5 truncate text-[10.5px] text-ink-muted">
                        {assignment.member.employeeId ?? "—"}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle text-[12px] font-semibold text-ink tabular-nums">
                      {formatInventoryNumber(assignment.quantity)}
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle text-[12px] text-ink-secondary tabular-nums">
                      {formatInventoryNumber(assignment.returnedQuantity)}
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle text-[12px] font-semibold text-ink tabular-nums">
                      {formatInventoryNumber(assignment.remainingQuantity)}
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <StatusChip tone={RETURN_STATUS_TONE[assignment.returnStatus]}>
                        {formatReturnStatus(assignment.returnStatus)}
                      </StatusChip>
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <span
                        className="block truncate text-[11px] text-ink-muted"
                        title={formatDisplayDate(assignment.assignedAt)}
                      >
                        {formatDisplayDate(assignment.assignedAt)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle">
                      <Link
                        href={`/inventory/assignments/${assignment.id}`}
                        aria-label={`View assignment for ${assignment.item.name}`}
                        title="View assignment"
                        className={`inline-flex size-8 items-center justify-center rounded-lg border border-line bg-elevated text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand ${FOCUS_RING}`}
                      >
                        <ChevronRightIcon size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <InventoryPagination
            meta={meta}
            onPageChange={setPage}
            disabled={loading}
            itemLabel="assignments"
          />
        </>
      )}
    </section>
  );
};

const MemberInventoryView = ({ viewer }: { viewer: OperixViewer }) => {
  const assignmentHook = useInventoryAssignments(viewer);

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <header className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink">
            Assigned Inventory
          </h1>
          <BoxIcon size={21} className="shrink-0 text-brand" />
        </div>
        <p className="mt-1 max-w-[70ch] text-[12.5px] text-pretty text-ink-secondary">
          View returnable Inventory currently assigned to you.
        </p>
      </header>
      <MemberAssignmentFilters hook={assignmentHook} />
      <MemberAssignmentsTable hook={assignmentHook} />
    </div>
  );
};

export const InventoryManagerOverview = () => {
  const { viewer } = useAuth();
  if (!viewer) return null;
  return <ManagerInventoryView viewer={viewer} />;
};

export const MyInventory = () => {
  const { viewer } = useAuth();
  if (!viewer) return null;
  return <MemberInventoryView viewer={viewer} />;
};

/**
 * Inventory landing.
 *
 * Super Admin / Admin see the manager workspace (summary, filters, items and
 * low-stock alerts). Members see their own returnable assignments. Every value
 * is read from the existing authorized Inventory endpoints; unsupported
 * reference concepts (warehouses, valuation, trends, import/export) are not
 * rendered.
 */
export const InventoryLanding = () => {
  const { viewer } = useAuth();
  if (!viewer) return null;
  if (viewer.role === "MEMBER") return <MemberInventoryView viewer={viewer} />;
  return <ManagerInventoryView viewer={viewer} />;
};
