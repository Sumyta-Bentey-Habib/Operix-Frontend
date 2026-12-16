"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { formatDisplayDate } from "@/utils/date";
import { inventoryAssignmentApi } from "../../api/inventory-assignment.api";
import { useInventoryAssignment } from "../../hooks/use-inventory-assignment";
import { useInventoryAssignments } from "../../hooks/use-inventory-assignments";
import type {
  InventoryAssignment,
  InventoryAssignmentFilterState,
  InventoryReturnStatus,
} from "../../types/inventory.types";
import { canManageInventory, canReturnInventoryAssignment } from "../../types/inventory.types";
import { formatInventoryNumber, formatReturnStatus } from "../../utils/inventory-display";
import { getInventoryErrorMessage } from "../../utils/inventory-errors";
import { validatePositiveInteger } from "../../utils/inventory-form";
import {
  CARD_CLASS,
  ChevronRightIcon,
  COMPACT_APPLY_BUTTON_CLASS,
  COMPACT_SECONDARY_BUTTON_CLASS,
  FILTER_INPUT_CLASS,
  FOCUS_RING,
  InventoryItemGlyph,
  InventoryPagination,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  SelectControl,
  StatusChip,
  UsersIcon,
  type StatusTone,
} from "../InventoryLanding/InventoryLandingParts";
import {
  ArrowLeftIcon,
  DetailField,
  DIALOG_ERROR_CLASS,
  FormField,
  FORM_CONTROL_CLASS,
  FORM_TEXTAREA_CLASS,
  InlineEmptyState,
  InlineErrorState,
  InventoryBreadcrumb,
  InventoryDialog,
  InventoryPageHeader,
  InventorySectionNav,
  ListTableHeader,
  RefreshActionButton,
  ReturnIcon,
  SectionHeading,
  SUBPAGE_ROOT_CLASS,
  TABLE_CELL_CLASS,
  TABLE_HEAD_CLASS,
  TableSkeleton,
} from "./InventorySubpageParts";

const RETURN_STATUSES: InventoryReturnStatus[] = ["OUTSTANDING", "PARTIALLY_RETURNED", "RETURNED"];

const RETURN_STATUS_TONE: Record<InventoryReturnStatus, StatusTone> = {
  OUTSTANDING: "caution",
  PARTIALLY_RETURNED: "brand",
  RETURNED: "positive",
};

const AssignmentFilters = ({
  hook,
  memberMode = false,
}: {
  hook: ReturnType<typeof useInventoryAssignments>;
  memberMode?: boolean;
}) => {
  const filters = hook.draftFilters;
  const update = (patch: Partial<InventoryAssignmentFilterState>) =>
    hook.setDraftFilters({ ...filters, ...patch });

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
        {!memberMode ? (
          <>
            <label className="flex min-w-[140px] flex-[1_1_170px] flex-col gap-1">
              <span className="text-[11px] font-medium text-ink-secondary">Team ID</span>
              <input
                aria-label="Filter by team ID"
                placeholder="Filter by Team ID..."
                value={filters.teamId}
                onChange={(event) => update({ teamId: event.target.value })}
                className={FILTER_INPUT_CLASS}
              />
            </label>
            <label className="flex min-w-[140px] flex-[1_1_170px] flex-col gap-1">
              <span className="text-[11px] font-medium text-ink-secondary">Member ID</span>
              <input
                aria-label="Filter by member ID"
                placeholder="Filter by Member ID..."
                value={filters.memberId}
                onChange={(event) => update({ memberId: event.target.value })}
                className={FILTER_INPUT_CLASS}
              />
            </label>
          </>
        ) : null}

        <label className="flex min-w-[140px] flex-[1.2_1_180px] flex-col gap-1">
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
      {hook.filterError ? (
        <p role="alert" className="text-[11.5px] font-medium text-critical">
          {hook.filterError}
        </p>
      ) : null}
    </div>
  );
};

const AssignmentTable = ({
  hook,
  title,
}: {
  hook: ReturnType<typeof useInventoryAssignments>;
  title: string;
}) => {
  const { assignments, meta, loading, error, refresh, resetFilters } = hook;
  const showInitialLoading = loading && assignments.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && assignments.length === 0;
  const showRows = !showError && assignments.length > 0;

  return (
    <section
      aria-label="Inventory assignments"
      aria-busy={loading || undefined}
      className={`${CARD_CLASS} flex min-w-0 flex-1 flex-col overflow-hidden`}
    >
      <ListTableHeader
        title={title}
        countLabel={
          assignments.length > 0
            ? `${formatInventoryNumber(meta.total ?? assignments.length)} Assignments`
            : null
        }
        actions={
          <RefreshActionButton
            label="Refresh"
            ariaLabel="Refresh assignments"
            onClick={() => void refresh()}
            loading={loading}
          />
        }
      />

      {showInitialLoading ? <TableSkeleton label="Loading assignments..." rows={6} /> : null}

      {showError ? (
        <InlineErrorState
          message={getInventoryErrorMessage(error)}
          onRetry={() => void refresh()}
        />
      ) : null}

      {showEmpty ? (
        <InlineEmptyState
          icon={<UsersIcon size={20} />}
          title="No Assignments"
          message="No Inventory Assignments match this view."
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
              className={`w-full min-w-[1040px] table-fixed border-collapse text-left transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              <caption className="sr-only">{title}</caption>
              <colgroup>
                <col />
                <col className="w-[165px]" />
                <col className="w-[78px]" />
                <col className="w-[80px]" />
                <col className="w-[86px]" />
                <col className="w-[146px]" />
                <col className="w-[120px]" />
                <col className="w-[64px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-line bg-subtle">
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Item
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Member
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                    Assigned
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                    Returned
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                    Remaining
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Status
                  </th>
                  <th scope="col" className={TABLE_HEAD_CLASS}>
                    Assigned At
                  </th>
                  <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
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
                    <td className={TABLE_CELL_CLASS}>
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
                    <td className={TABLE_CELL_CLASS}>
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
                    <td
                      className={`${TABLE_CELL_CLASS} text-right text-[12px] font-semibold text-ink tabular-nums`}
                    >
                      {formatInventoryNumber(assignment.quantity)}
                    </td>
                    <td
                      className={`${TABLE_CELL_CLASS} text-right text-[12px] text-ink-secondary tabular-nums`}
                    >
                      {formatInventoryNumber(assignment.returnedQuantity)}
                    </td>
                    <td
                      className={`${TABLE_CELL_CLASS} text-right text-[12px] font-semibold text-ink tabular-nums`}
                    >
                      {formatInventoryNumber(assignment.remainingQuantity)}
                    </td>
                    <td className={TABLE_CELL_CLASS}>
                      <StatusChip tone={RETURN_STATUS_TONE[assignment.returnStatus]}>
                        {formatReturnStatus(assignment.returnStatus)}
                      </StatusChip>
                    </td>
                    <td className={TABLE_CELL_CLASS}>
                      <span
                        className="block truncate text-[11px] text-ink-muted"
                        title={formatDisplayDate(assignment.assignedAt)}
                      >
                        {formatDisplayDate(assignment.assignedAt)}
                      </span>
                    </td>
                    <td className={`${TABLE_CELL_CLASS} text-right`}>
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
            onPageChange={hook.setPage}
            disabled={loading}
            itemLabel="assignments"
          />
        </>
      ) : null}
    </section>
  );
};

export const InventoryAssignmentList = ({ memberMode = false }: { memberMode?: boolean }) => {
  const { viewer } = useAuth();
  const hook = useInventoryAssignments(viewer);
  const isMember = viewer?.role === "MEMBER";
  const canManage = canManageInventory(viewer);
  const showMemberMode = memberMode || isMember;

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[{ label: "Inventory", href: "/inventory" }, { label: "Assignments" }]}
      />

      <InventoryPageHeader
        icon={<UsersIcon size={19} />}
        title="Assignments"
        description={
          showMemberMode
            ? "View returnable Inventory assignments issued to you."
            : "Track returnable Inventory issued to Members and process returns."
        }
        actions={
          <Link href="/inventory" className={SECONDARY_BUTTON_CLASS}>
            <ArrowLeftIcon size={14} />
            Back to Inventory
          </Link>
        }
      />

      {canManage ? <InventorySectionNav active="assignments" /> : null}

      <AssignmentFilters hook={hook} memberMode={showMemberMode} />
      <AssignmentTable hook={hook} title={showMemberMode ? "My Assignments" : "Assignments"} />
    </div>
  );
};

const ReturnDialog = ({
  assignment,
  onClose,
  onSaved,
}: {
  assignment: InventoryAssignment;
  onClose: () => void;
  onSaved: (next: InventoryAssignment) => void;
}) => {
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async () => {
    if (pending) return;

    const quantityError = validatePositiveInteger(quantity, "Quantity");
    if (quantityError) {
      setError(quantityError);
      return;
    }

    const parsedQuantity = Number.parseInt(quantity.trim(), 10);
    if (parsedQuantity > assignment.remainingQuantity) {
      setError("Return quantity must be within the remaining assigned quantity.");
      return;
    }

    setPending(true);
    setError(null);
    try {
      const next = await inventoryAssignmentApi.returnItems(assignment.id, {
        quantity: parsedQuantity,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      onSaved(next);
    } catch (submitError) {
      setError(getInventoryErrorMessage(submitError));
    } finally {
      setPending(false);
    }
  };

  return (
    <InventoryDialog
      title="Return Inventory"
      description="Record returned quantities for this assignment."
      onClose={onClose}
      pending={pending}
      maxWidthClass="max-w-[500px]"
    >
      <form
        className="grid gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {error ? (
          <p role="alert" className={DIALOG_ERROR_CLASS}>
            {error}
          </p>
        ) : null}

        <p className="rounded-[9px] border border-line-subtle bg-subtle px-3 py-2 text-[11.5px] text-ink-secondary">
          Remaining quantity:{" "}
          <span className="font-semibold text-ink tabular-nums">
            {formatInventoryNumber(assignment.remainingQuantity)}
          </span>
        </p>

        <FormField label="Quantity">
          <input
            data-autofocus
            className={FORM_CONTROL_CLASS}
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </FormField>

        <FormField label="Note">
          <textarea
            className={FORM_TEXTAREA_CLASS}
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={SECONDARY_BUTTON_CLASS}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending} className={PRIMARY_BUTTON_CLASS}>
            {pending ? "Returning..." : "Return Inventory"}
          </button>
        </div>
      </form>
    </InventoryDialog>
  );
};

export const InventoryAssignmentDetails = ({ assignmentId }: { assignmentId: string }) => {
  const { viewer } = useAuth();
  const { assignment, setAssignment, loading, error, refresh } =
    useInventoryAssignment(assignmentId);
  const [returnOpen, setReturnOpen] = useState(false);

  const isManager = canManageInventory(viewer);
  const canReturn = assignment ? canReturnInventoryAssignment(viewer, assignment) : false;
  const showSkeleton = loading && !assignment;
  const showError = Boolean(error) && !loading;
  const showAssignment = Boolean(assignment) && !loading && !error;

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[
          { label: "Inventory", href: "/inventory" },
          { label: "Assignments", href: "/inventory/assignments" },
          { label: assignment?.item.name ?? "Assignment" },
        ]}
      />

      <InventoryPageHeader
        icon={<UsersIcon size={19} />}
        title={assignment?.item.name ?? "Assignment"}
        meta={
          assignment ? (
            <StatusChip tone={RETURN_STATUS_TONE[assignment.returnStatus]}>
              {formatReturnStatus(assignment.returnStatus)}
            </StatusChip>
          ) : null
        }
        description={
          assignment
            ? `${assignment.item.sku} · ${assignment.member.name}`
            : "Assignment custody details and supported return workflow."
        }
        actions={
          <Link href="/inventory/assignments" className={SECONDARY_BUTTON_CLASS}>
            <ArrowLeftIcon size={14} />
            Back to Assignments
          </Link>
        }
      />

      {showSkeleton ? (
        <section className={`${CARD_CLASS} p-4`} aria-busy="true">
          <span role="status" aria-live="polite" className="sr-only">
            Loading assignment...
          </span>
          <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
            <span className="block h-3 w-32 rounded bg-subtle" />
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[0, 1, 2].map((tile) => (
                <span key={tile} className="block h-16 rounded-[12px] bg-subtle" />
              ))}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((field) => (
                <span key={field} className="block h-14 rounded-[12px] bg-subtle" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {showError ? (
        <section className={CARD_CLASS} aria-label="Assignment error">
          <InlineErrorState
            message={getInventoryErrorMessage(error)}
            onRetry={() => void refresh()}
          />
        </section>
      ) : null}

      {showAssignment && assignment ? (
        <div
          className={`grid min-w-0 gap-3.5 ${
            isManager ? "xl:grid-cols-[minmax(0,1fr)_320px]" : ""
          }`}
        >
          <section
            aria-labelledby="assignment-details-heading"
            className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
          >
            <SectionHeading
              titleId="assignment-details-heading"
              icon={<UsersIcon size={15} />}
              title="Assignment Details"
              description="Custody quantities and the assignment record"
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <DetailField label="Assigned Quantity">
                <span className="text-[1.35rem] leading-none font-bold tabular-nums">
                  {formatInventoryNumber(assignment.quantity)}
                </span>
              </DetailField>
              <DetailField label="Returned Quantity">
                <span className="text-[1.35rem] leading-none font-bold tabular-nums">
                  {formatInventoryNumber(assignment.returnedQuantity)}
                </span>
              </DetailField>
              <DetailField label="Remaining Quantity">
                <span className="text-[1.35rem] leading-none font-bold tabular-nums">
                  {formatInventoryNumber(assignment.remainingQuantity)}
                </span>
              </DetailField>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Item Name">
                {isManager ? (
                  <Link
                    href={`/inventory/items/${assignment.item.id}`}
                    className="rounded-md underline-offset-2 hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {assignment.item.name}
                  </Link>
                ) : (
                  assignment.item.name
                )}
              </DetailField>
              <DetailField label="SKU">
                <span className="font-mono text-[11.5px] font-medium text-ink-secondary">
                  {assignment.item.sku}
                </span>
              </DetailField>
              <DetailField label="Member">
                {assignment.member.name}
                {assignment.member.designation ? (
                  <span className="mt-0.5 block text-[11px] font-normal text-ink-secondary">
                    {assignment.member.designation}
                  </span>
                ) : null}
              </DetailField>
              <DetailField label="Employee ID">{assignment.member.employeeId ?? "—"}</DetailField>
              <DetailField label="Status">
                <StatusChip tone={RETURN_STATUS_TONE[assignment.returnStatus]}>
                  {formatReturnStatus(assignment.returnStatus)}
                </StatusChip>
              </DetailField>
              <DetailField label="Assigned At">
                {formatDisplayDate(assignment.assignedAt)}
              </DetailField>
              <DetailField label="Returned At">
                {assignment.returnedAt ? formatDisplayDate(assignment.returnedAt) : "—"}
              </DetailField>
              <DetailField label="Assigned By">{assignment.assignedBy.name}</DetailField>
            </div>
            {!isManager ? (
              <p className="rounded-[10px] border border-line-subtle bg-subtle px-3 py-2 text-[11.5px] leading-relaxed text-ink-secondary">
                Only an Admin or Super Admin can process returns for this assignment.
              </p>
            ) : null}
          </section>

          {isManager ? (
            <aside className="flex min-w-0 flex-col gap-3.5" aria-label="Return workflow">
              <section
                aria-labelledby="return-workflow-heading"
                className={`${CARD_CLASS} flex min-w-0 flex-1 flex-col gap-3 p-4`}
              >
                <SectionHeading
                  titleId="return-workflow-heading"
                  icon={<ReturnIcon size={15} />}
                  title="Return Inventory"
                  description="Process a partial or full return against this assignment"
                />
                <DetailField label="Remaining Quantity">
                  <span className="text-[1.35rem] leading-none font-bold tabular-nums">
                    {formatInventoryNumber(assignment.remainingQuantity)}
                  </span>
                </DetailField>
                <button
                  type="button"
                  className={`${PRIMARY_BUTTON_CLASS} w-full`}
                  disabled={!canReturn}
                  title={!canReturn ? "This assignment has been fully returned." : undefined}
                  aria-haspopup="dialog"
                  onClick={() => setReturnOpen(true)}
                >
                  <ReturnIcon size={15} />
                  Return
                </button>
                <p className="mt-auto rounded-[12px] border border-line-subtle bg-subtle px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
                  {canReturn
                    ? "Return quantity must be within the remaining assigned quantity."
                    : "This assignment has been fully returned."}
                </p>
              </section>
            </aside>
          ) : null}
        </div>
      ) : null}

      {assignment && isManager && returnOpen ? (
        <ReturnDialog
          assignment={assignment}
          onClose={() => setReturnOpen(false)}
          onSaved={(next) => {
            setReturnOpen(false);
            setAssignment(next);
          }}
        />
      ) : null}
    </div>
  );
};
