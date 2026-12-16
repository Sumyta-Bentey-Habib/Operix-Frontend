"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import { useInventoryTransactions } from "../../hooks/use-inventory-transactions";
import type {
  InventoryTransaction,
  InventoryTransactionFilterState,
  InventoryTransactionType,
} from "../../types/inventory.types";
import { formatInventoryNumber, formatTransactionType } from "../../utils/inventory-display";
import { getInventoryErrorMessage } from "../../utils/inventory-errors";
import {
  CARD_CLASS,
  COMPACT_APPLY_BUTTON_CLASS,
  COMPACT_SECONDARY_BUTTON_CLASS,
  FILTER_INPUT_CLASS,
  HistoryIcon,
  InventoryItemGlyph,
  InventoryPagination,
  SECONDARY_BUTTON_CLASS,
  SelectControl,
  StatusChip,
  UsersIcon,
  type StatusTone,
} from "../InventoryLanding/InventoryLandingParts";
import {
  ArrowDownToLineIcon,
  ArrowLeftIcon,
  ArrowUpFromLineIcon,
  InlineEmptyState,
  InlineErrorState,
  InventoryBreadcrumb,
  InventoryPageHeader,
  InventorySectionNav,
  ListTableHeader,
  RefreshActionButton,
  ReturnIcon,
  SlidersIcon,
  SUBPAGE_ROOT_CLASS,
  TABLE_CELL_CLASS,
  TABLE_HEAD_CLASS,
  TableSkeleton,
} from "./InventorySubpageParts";

const TRANSACTION_TYPES: InventoryTransactionType[] = [
  "STOCK_IN",
  "STOCK_OUT",
  "ADJUSTMENT_IN",
  "ADJUSTMENT_OUT",
  "ASSIGN",
  "RETURN",
];

const TRANSACTION_TYPE_META: Record<
  InventoryTransactionType,
  { tone: StatusTone; icon: ReactNode }
> = {
  STOCK_IN: { tone: "positive", icon: <ArrowDownToLineIcon size={12} /> },
  STOCK_OUT: { tone: "caution", icon: <ArrowUpFromLineIcon size={12} /> },
  ADJUSTMENT_IN: { tone: "brand", icon: <SlidersIcon size={12} /> },
  ADJUSTMENT_OUT: { tone: "critical", icon: <SlidersIcon size={12} /> },
  ASSIGN: { tone: "brand", icon: <UsersIcon size={12} /> },
  RETURN: { tone: "positive", icon: <ReturnIcon size={12} /> },
};

const TransactionFilters = ({ hook }: { hook: ReturnType<typeof useInventoryTransactions> }) => {
  const filters = hook.draftFilters;
  const update = (patch: Partial<InventoryTransactionFilterState>) =>
    hook.setDraftFilters({ ...filters, ...patch });

  return (
    <section className={`${CARD_CLASS} min-w-0 p-4`}>
      <form
        aria-label="Transaction filters"
        onSubmit={(event) => {
          event.preventDefault();
          hook.applyFilters();
        }}
        className="flex min-w-0 flex-wrap items-end gap-2"
      >
        <div className="flex min-w-[140px] flex-[1_1_150px] flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-secondary">Type</span>
          <SelectControl
            ariaLabel="Filter by transaction type"
            value={filters.type}
            onChange={(value) => update({ type: value as InventoryTransactionType | "ALL" })}
          >
            <option value="ALL">All types</option>
            {TRANSACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {formatTransactionType(type)}
              </option>
            ))}
          </SelectControl>
        </div>

        {(
          [
            ["teamId", "Team ID"],
            ["itemId", "Item ID"],
            ["memberId", "Member ID"],
            ["actorId", "Actor ID"],
          ] as const
        ).map(([field, label]) => (
          <label key={field} className="flex min-w-[130px] flex-[1_1_150px] flex-col gap-1">
            <span className="text-[11px] font-medium text-ink-secondary">{label}</span>
            <input
              aria-label={`Filter by ${label.charAt(0).toLowerCase()}${label.slice(1)}`}
              placeholder={`Filter by ${label}...`}
              value={filters[field]}
              onChange={(event) => update({ [field]: event.target.value })}
              className={FILTER_INPUT_CLASS}
            />
          </label>
        ))}

        <label className="flex min-w-[162px] flex-[1.1_1_172px] flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-secondary">From</span>
          <input
            type="datetime-local"
            aria-label="Filter from date"
            value={filters.from}
            onChange={(event) => update({ from: event.target.value })}
            className={FILTER_INPUT_CLASS}
          />
        </label>
        <label className="flex min-w-[162px] flex-[1.1_1_172px] flex-col gap-1">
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
      {hook.filterError ? (
        <p role="alert" className="mt-2 text-[11.5px] font-medium text-critical">
          {hook.filterError}
        </p>
      ) : null}
    </section>
  );
};

const TransactionTable = ({ hook }: { hook: ReturnType<typeof useInventoryTransactions> }) => {
  const { transactions, meta, loading, error, refresh, resetFilters } = hook;
  const showInitialLoading = loading && transactions.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && transactions.length === 0;
  const showRows = !showError && transactions.length > 0;

  const reasonAndNote = (transaction: InventoryTransaction) => {
    const reason = transaction.reason?.trim();
    const note = transaction.note?.trim();
    if (!reason && !note) {
      return <span className="text-[11px] text-ink-muted">—</span>;
    }
    return (
      <div className="min-w-0">
        {reason ? (
          <p className="line-clamp-2 text-[12px] leading-snug text-ink" title={reason}>
            {reason}
          </p>
        ) : null}
        {note ? (
          <p
            className={`line-clamp-2 text-[11px] leading-snug text-ink-secondary ${
              reason ? "mt-0.5" : ""
            }`}
            title={note}
          >
            {note}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <section
      aria-label="Inventory transactions"
      aria-busy={loading || undefined}
      className={`${CARD_CLASS} flex min-w-0 flex-1 flex-col overflow-hidden`}
    >
      <ListTableHeader
        title="Transactions"
        countLabel={
          transactions.length > 0
            ? `${formatInventoryNumber(meta.total ?? transactions.length)} Entries`
            : null
        }
        actions={
          <RefreshActionButton
            label="Refresh"
            ariaLabel="Refresh ledger"
            onClick={() => void refresh()}
            loading={loading}
          />
        }
      />

      {showInitialLoading ? <TableSkeleton label="Loading transactions..." rows={6} /> : null}

      {showError ? (
        <InlineErrorState
          message={getInventoryErrorMessage(error)}
          onRetry={() => void refresh()}
        />
      ) : null}

      {showEmpty ? (
        <InlineEmptyState
          icon={<HistoryIcon size={20} />}
          title="No Transactions"
          message="No Inventory ledger entries match this view."
          action={
            <button type="button" onClick={resetFilters} className={COMPACT_SECONDARY_BUTTON_CLASS}>
              Reset filters
            </button>
          }
        />
      ) : null}

      {showRows ? (
        <>
          <div className="flex-1 overflow-x-auto">
            <table
              className={`w-full min-w-[1320px] table-fixed border-collapse text-left transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              <caption className="sr-only">Inventory transactions</caption>
              <colgroup>
                <col />
                <col className="w-[140px]" />
                <col className="w-[88px]" />
                <col className="w-[88px]" />
                <col className="w-[96px]" />
                <col className="w-[150px]" />
                <col className="w-[130px]" />
                <col className="w-[180px]" />
                <col className="w-[120px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-line bg-subtle">
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Item
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Type
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                    Quantity
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                    Previous
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                    Resulting
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Member
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Actor
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Reason / Note
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {transactions.map((transaction) => {
                  const typeMeta = TRANSACTION_TYPE_META[transaction.type];
                  return (
                    <tr
                      key={transaction.id}
                      data-transaction-row={transaction.id}
                      className="transition-colors hover:bg-hover"
                    >
                      <td className={TABLE_CELL_CLASS}>
                        <Link
                          href={`/inventory/items/${transaction.item.id}`}
                          className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-subtle text-ink-secondary"
                          >
                            <InventoryItemGlyph name={transaction.item.name} size={15} />
                          </span>
                          <span className="min-w-0">
                            <span
                              className="block truncate text-[12.5px] font-semibold text-ink hover:text-brand"
                              title={transaction.item.name}
                            >
                              {transaction.item.name}
                            </span>
                            <span className="mt-0.5 block truncate font-mono text-[10.5px] text-ink-muted">
                              {transaction.item.sku}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className={TABLE_CELL_CLASS}>
                        <StatusChip tone={typeMeta.tone} icon={typeMeta.icon}>
                          {formatTransactionType(transaction.type)}
                        </StatusChip>
                      </td>
                      <td
                        className={`${TABLE_CELL_CLASS} text-right text-[12px] font-semibold text-ink tabular-nums`}
                      >
                        {formatInventoryNumber(transaction.quantity)}
                      </td>
                      <td
                        className={`${TABLE_CELL_CLASS} text-right text-[12px] text-ink-secondary tabular-nums`}
                      >
                        {formatInventoryNumber(transaction.previousQuantity)}
                      </td>
                      <td
                        className={`${TABLE_CELL_CLASS} text-right text-[12px] font-semibold text-ink tabular-nums`}
                      >
                        {formatInventoryNumber(transaction.resultingQuantity)}
                      </td>
                      <td className={TABLE_CELL_CLASS}>
                        {transaction.member ? (
                          <>
                            <p
                              className="truncate text-[12px] font-medium text-ink"
                              title={transaction.member.name}
                            >
                              {transaction.member.name}
                            </p>
                            <p className="mt-0.5 truncate text-[10.5px] text-ink-muted">
                              {transaction.member.employeeId ??
                                obfuscateId(transaction.member.id, "MEM")}
                            </p>
                          </>
                        ) : (
                          <span className="text-[11px] text-ink-muted">—</span>
                        )}
                      </td>
                      <td className={TABLE_CELL_CLASS}>
                        <span
                          className="block truncate text-[12px] text-ink-secondary"
                          title={transaction.actor.name}
                        >
                          {transaction.actor.name}
                        </span>
                      </td>
                      <td className={TABLE_CELL_CLASS}>{reasonAndNote(transaction)}</td>
                      <td className={TABLE_CELL_CLASS}>
                        <span
                          className="block truncate text-[11px] text-ink-muted"
                          title={formatDisplayDate(transaction.createdAt)}
                        >
                          {formatDisplayDate(transaction.createdAt)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <InventoryPagination
            meta={meta}
            onPageChange={hook.setPage}
            disabled={loading}
            itemLabel="transactions"
          />
        </>
      ) : null}
    </section>
  );
};

export const InventoryTransactionList = () => {
  const { viewer } = useAuth();
  const hook = useInventoryTransactions(viewer);
  const isManager = viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[{ label: "Inventory", href: "/inventory" }, { label: "Transactions" }]}
      />

      <InventoryPageHeader
        icon={<HistoryIcon size={19} />}
        title="Transactions"
        description="Immutable stock ledger. Corrections use new Adjustments."
        actions={
          <Link href="/inventory" className={SECONDARY_BUTTON_CLASS}>
            <ArrowLeftIcon size={14} />
            Back to Inventory
          </Link>
        }
      />

      {isManager ? <InventorySectionNav active="transactions" /> : null}

      <TransactionFilters hook={hook} />
      <TransactionTable hook={hook} />
    </div>
  );
};
