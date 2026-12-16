"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useMembers } from "@/features/members/hooks/use-members";
import { formatDisplayDate } from "@/utils/date";
import { inventoryAssignmentApi } from "../../api/inventory-assignment.api";
import { inventoryStockApi } from "../../api/inventory-stock.api";
import { useInventoryItem } from "../../hooks/use-inventory-item";
import type { InventoryAdjustmentDirection, InventoryItem } from "../../types/inventory.types";
import {
  canAdjustInventoryItem,
  canAssignInventoryItem,
  canManageInventory,
  canStockInInventoryItem,
  canStockOutInventoryItem,
} from "../../types/inventory.types";
import { formatInventoryNumber, getStockLevelLabel } from "../../utils/inventory-display";
import { getInventoryErrorMessage } from "../../utils/inventory-errors";
import { validatePositiveInteger } from "../../utils/inventory-form";
import {
  AlertTriangleIcon,
  BoxIcon,
  CARD_CLASS,
  CheckCircleIcon,
  COMPACT_SECONDARY_BUTTON_CLASS,
  InventoryItemGlyph,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  StatusChip,
  TagIcon,
  TeamIcon,
  XCircleIcon,
} from "../InventoryLanding/InventoryLandingParts";
import {
  ArrowDownToLineIcon,
  ArrowLeftIcon,
  ArrowUpFromLineIcon,
  DetailField,
  DIALOG_ERROR_CLASS,
  FormField,
  FormSelect,
  FORM_CONTROL_CLASS,
  FORM_LABEL_CLASS,
  FORM_TEXTAREA_CLASS,
  InlineErrorState,
  InventoryBreadcrumb,
  InventoryDialog,
  InventoryPageHeader,
  PencilIcon,
  SectionHeading,
  SlidersIcon,
  SUBPAGE_ROOT_CLASS,
  UserPlusIcon,
} from "./InventorySubpageParts";

type StockDialogKind = "stock-in" | "stock-out" | "adjustment" | "assign";

const StockLevelChip = ({ item }: { item: Pick<InventoryItem, "isOutOfStock" | "isLowStock"> }) => {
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

const DetailSkeleton = () => (
  <div aria-busy="true" className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
    <span role="status" aria-live="polite" className="sr-only">
      Loading item...
    </span>
    <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
      <span className="block h-3 w-32 rounded bg-subtle" />
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <span key={tile} className="block h-16 rounded-[12px] bg-subtle" />
        ))}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((field) => (
          <span key={field} className="block h-14 rounded-[12px] bg-subtle" />
        ))}
      </div>
    </div>
  </div>
);

const MemberSelect = ({
  teamId,
  value,
  onChange,
  optional = false,
}: {
  teamId: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
}) => {
  const { members, meta, loading, error, setPage, refresh } = useMembers(1, 20, teamId);
  return (
    <div className="grid gap-1.5">
      <span className={FORM_LABEL_CLASS}>{optional ? "Member (optional)" : "Member"}</span>
      <FormSelect
        ariaLabel={optional ? "Member (optional)" : "Member"}
        value={value}
        onChange={onChange}
        disabled={loading}
      >
        {optional ? (
          <option value="">No Member</option>
        ) : (
          <option value="">Select active Member</option>
        )}
        {members.map((member) => (
          <option key={member.id} value={member.id} disabled={member.status !== "ACTIVE"}>
            {member.name} ({member.employeeId ?? "Member"})
            {member.status !== "ACTIVE" ? " (inactive)" : ""}
          </option>
        ))}
      </FormSelect>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-ink-secondary">
          {loading
            ? "Loading Members..."
            : `Member page ${meta.page} of ${Math.max(1, meta.totalPages)}`}
        </span>
        {meta.totalPages > 1 ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className={COMPACT_SECONDARY_BUTTON_CLASS}
              disabled={loading || meta.page <= 1}
              onClick={() => setPage(meta.page - 1)}
            >
              Previous Members
            </button>
            <button
              type="button"
              className={COMPACT_SECONDARY_BUTTON_CLASS}
              disabled={loading || meta.page >= meta.totalPages}
              onClick={() => setPage(meta.page + 1)}
            >
              Next Members
            </button>
          </div>
        ) : null}
      </div>
      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span role="alert" className="text-[11px] font-medium text-critical">
            Unable to load Member options.
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className={COMPACT_SECONDARY_BUTTON_CLASS}
          >
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
};

const StockCommandDialog = ({
  kind,
  item,
  onClose,
  onSaved,
}: {
  kind: StockDialogKind;
  item: InventoryItem;
  onClose: () => void;
  onSaved: (nextItem?: InventoryItem) => Promise<void>;
}) => {
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [memberId, setMemberId] = useState("");
  const [direction, setDirection] = useState<InventoryAdjustmentDirection>("INCREASE");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title = {
    "stock-in": "Stock In",
    "stock-out": "Stock Out",
    adjustment: "Inventory Adjustment",
    assign: "Assign Inventory",
  }[kind];

  const description = {
    "stock-in": "Increase the available quantity for this item.",
    "stock-out": "Decrease available quantity and record the reason.",
    adjustment: "Correct the recorded quantity with a stated reason.",
    assign: "Issue returnable stock to an eligible Member of the owning team.",
  }[kind];

  const submit = async () => {
    if (pending) return;

    const quantityError = validatePositiveInteger(quantity, "Quantity");
    if (quantityError) {
      setError(quantityError);
      return;
    }

    if ((kind === "stock-out" || kind === "adjustment") && !reason.trim()) {
      setError("Reason is required.");
      return;
    }

    if (kind === "assign" && !memberId) {
      setError("Select a Member.");
      return;
    }

    setPending(true);
    setError(null);
    const parsedQuantity = Number.parseInt(quantity.trim(), 10);

    try {
      if (kind === "stock-in") {
        const next = await inventoryStockApi.stockIn(item.id, {
          quantity: parsedQuantity,
          ...(note.trim() ? { note: note.trim() } : {}),
        });
        await onSaved(next);
      } else if (kind === "stock-out") {
        const next = await inventoryStockApi.stockOut(item.id, {
          quantity: parsedQuantity,
          reason: reason.trim(),
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(memberId ? { memberId } : {}),
        });
        await onSaved(next);
      } else if (kind === "adjustment") {
        const next = await inventoryStockApi.adjust(item.id, {
          direction,
          quantity: parsedQuantity,
          reason: reason.trim(),
          ...(note.trim() ? { note: note.trim() } : {}),
        });
        await onSaved(next);
      } else {
        await inventoryAssignmentApi.create(item.id, {
          memberId,
          quantity: parsedQuantity,
          ...(note.trim() ? { note: note.trim() } : {}),
        });
        await onSaved();
      }
    } catch (submitError) {
      setError(getInventoryErrorMessage(submitError));
    } finally {
      setPending(false);
    }
  };

  return (
    <InventoryDialog
      title={title}
      description={description}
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

        <FormField label="Quantity">
          <input
            data-autofocus
            className={FORM_CONTROL_CLASS}
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </FormField>

        {kind === "adjustment" ? (
          <FormField label="Direction">
            <FormSelect
              value={direction}
              onChange={(value) => setDirection(value as InventoryAdjustmentDirection)}
            >
              <option value="INCREASE">Increase</option>
              <option value="DECREASE">Decrease</option>
            </FormSelect>
          </FormField>
        ) : null}

        {kind === "stock-out" || kind === "adjustment" ? (
          <FormField label="Reason">
            <input
              className={FORM_CONTROL_CLASS}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </FormField>
        ) : null}

        {kind === "stock-out" || kind === "assign" ? (
          <MemberSelect
            teamId={item.team.id}
            value={memberId}
            onChange={setMemberId}
            optional={kind === "stock-out"}
          />
        ) : null}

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
            {pending ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </InventoryDialog>
  );
};

export const InventoryItemDetails = ({ itemId }: { itemId: string }) => {
  const { viewer } = useAuth();
  const { item, setItem, loading, error, refresh } = useInventoryItem(itemId);
  const [dialog, setDialog] = useState<StockDialogKind | null>(null);

  const showSkeleton = loading && !item;
  const showError = Boolean(error) && !loading;
  const showItem = Boolean(item) && !loading && !error;
  const isManager = canManageInventory(viewer);

  const handleSaved = async (nextItem?: InventoryItem) => {
    setDialog(null);
    if (nextItem) {
      setItem(nextItem);
      return;
    }
    await refresh();
  };

  const stockInEnabled = item ? canStockInInventoryItem(viewer, item) : false;
  const stockOutEnabled = item ? canStockOutInventoryItem(viewer, item) : false;
  const adjustmentEnabled = item ? canAdjustInventoryItem(viewer, item) : false;
  const assignEnabled = item ? canAssignInventoryItem(viewer, item) : false;

  const inactiveReason = "Inactive items cannot be modified.";
  const permissionReason = "You do not have permission to perform this Inventory action.";

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[{ label: "Inventory", href: "/inventory" }, { label: item?.name ?? "Item" }]}
      />

      <InventoryPageHeader
        icon={
          item ? (
            <InventoryItemGlyph name={item.name} categoryName={item.category?.name} size={19} />
          ) : (
            <BoxIcon size={19} />
          )
        }
        title={item?.name ?? "Item"}
        meta={
          item ? (
            <>
              <StockLevelChip item={item} />
              <StatusChip tone={item.isActive ? "positive" : "neutral"}>
                {item.isActive ? "Active" : "Inactive"}
              </StatusChip>
              <StatusChip tone={item.isReturnable ? "brand" : "neutral"}>
                {item.isReturnable ? "Returnable" : "Consumable"}
              </StatusChip>
            </>
          ) : null
        }
        description={
          item
            ? item.category
              ? `${item.sku} · ${item.team.name} · ${item.category.name}`
              : `${item.sku} · ${item.team.name}`
            : "Review item details and authorized stock actions."
        }
        actions={
          <>
            <Link href="/inventory" className={SECONDARY_BUTTON_CLASS}>
              <ArrowLeftIcon size={14} />
              Back to Inventory
            </Link>
            {item && isManager ? (
              <Link href={`/inventory/items/${item.id}/edit`} className={SECONDARY_BUTTON_CLASS}>
                <PencilIcon size={14} />
                Edit
              </Link>
            ) : null}
          </>
        }
      />

      {showSkeleton ? <DetailSkeleton /> : null}

      {showError ? (
        <section className={CARD_CLASS} aria-label="Item error">
          <InlineErrorState
            message={getInventoryErrorMessage(error)}
            onRetry={() => void refresh()}
          />
        </section>
      ) : null}

      {showItem && item ? (
        <div className="grid min-w-0 gap-3.5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-3.5">
            <section
              aria-labelledby="stock-overview-heading"
              className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
            >
              <SectionHeading
                titleId="stock-overview-heading"
                icon={<BoxIcon size={15} />}
                title="Stock Overview"
                description="Derived from available quantity and reorder level"
              />
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <DetailField label="Available Quantity">
                  <span className="text-[1.35rem] leading-none font-bold tabular-nums">
                    {formatInventoryNumber(item.quantity)}
                  </span>
                </DetailField>
                <DetailField label="Reorder Level">
                  {item.lowStockThreshold !== null
                    ? formatInventoryNumber(item.lowStockThreshold)
                    : "—"}
                </DetailField>
                <DetailField label="Stock Status">
                  <StockLevelChip item={item} />
                </DetailField>
                <DetailField label="Classification">
                  <StatusChip tone={item.isReturnable ? "brand" : "neutral"}>
                    {item.isReturnable ? "Returnable" : "Consumable"}
                  </StatusChip>
                </DetailField>
              </div>
            </section>

            <section
              aria-labelledby="item-information-heading"
              className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
            >
              <SectionHeading
                titleId="item-information-heading"
                icon={<TagIcon size={15} />}
                title="Item Information"
                description="Catalog identity, ownership and audit metadata"
              />
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField label="SKU">
                  <span className="font-mono text-[11.5px] font-medium text-ink-secondary">
                    {item.sku}
                  </span>
                </DetailField>
                <DetailField label="Owning Team">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <TeamIcon size={12} className="shrink-0 text-ink-muted" />
                    <span className="truncate">{item.team.name}</span>
                  </span>
                </DetailField>
                <DetailField label="Category">
                  {item.category ? (
                    <Link
                      href={`/inventory/categories/${item.category.id}`}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-md underline-offset-2 hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <TagIcon size={12} className="shrink-0 text-ink-muted" />
                      <span className="truncate">{item.category.name}</span>
                    </Link>
                  ) : (
                    <span className="font-normal text-ink-secondary">Uncategorized</span>
                  )}
                </DetailField>
                <DetailField label="Item Status">
                  <StatusChip tone={item.isActive ? "positive" : "neutral"}>
                    {item.isActive ? "Active" : "Inactive"}
                  </StatusChip>
                </DetailField>
                <DetailField label="Created">{formatDisplayDate(item.createdAt)}</DetailField>
                <DetailField label="Updated">{formatDisplayDate(item.updatedAt)}</DetailField>
                <DetailField label="Description" className="sm:col-span-2 lg:col-span-3">
                  <span className="font-normal leading-relaxed text-ink-secondary">
                    {item.description?.trim() || "—"}
                  </span>
                </DetailField>
              </div>
            </section>
          </div>

          <aside className="flex min-w-0 flex-col gap-3.5" aria-label="Stock actions">
            <section
              aria-labelledby="stock-actions-heading"
              className={`${CARD_CLASS} flex min-w-0 flex-1 flex-col gap-3 p-4`}
            >
              <SectionHeading
                titleId="stock-actions-heading"
                icon={<ArrowDownToLineIcon size={15} />}
                title="Stock Actions"
                description="Authorized operations for this item"
              />
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className={`${PRIMARY_BUTTON_CLASS} w-full justify-start`}
                  disabled={!stockInEnabled}
                  title={
                    !stockInEnabled
                      ? !item.isActive
                        ? inactiveReason
                        : permissionReason
                      : undefined
                  }
                  aria-haspopup="dialog"
                  onClick={() => setDialog("stock-in")}
                >
                  <ArrowDownToLineIcon size={15} />
                  Stock In
                </button>
                <button
                  type="button"
                  className={`${SECONDARY_BUTTON_CLASS} w-full justify-start`}
                  disabled={!stockOutEnabled}
                  title={
                    !stockOutEnabled
                      ? !item.isActive
                        ? inactiveReason
                        : !isManager
                          ? permissionReason
                          : "Returnable items must use Assignment."
                      : undefined
                  }
                  aria-haspopup="dialog"
                  onClick={() => setDialog("stock-out")}
                >
                  <ArrowUpFromLineIcon size={15} />
                  Stock Out
                </button>
                <button
                  type="button"
                  className={`${SECONDARY_BUTTON_CLASS} w-full justify-start`}
                  disabled={!adjustmentEnabled}
                  title={
                    !adjustmentEnabled
                      ? !item.isActive
                        ? inactiveReason
                        : permissionReason
                      : undefined
                  }
                  aria-haspopup="dialog"
                  onClick={() => setDialog("adjustment")}
                >
                  <SlidersIcon size={15} />
                  Adjustment
                </button>
                <button
                  type="button"
                  className={`${SECONDARY_BUTTON_CLASS} w-full justify-start`}
                  disabled={!assignEnabled}
                  title={
                    !assignEnabled
                      ? !item.isActive
                        ? inactiveReason
                        : !isManager
                          ? permissionReason
                          : "Consumable items must use Stock Out."
                      : undefined
                  }
                  aria-haspopup="dialog"
                  onClick={() => setDialog("assign")}
                >
                  <UserPlusIcon size={15} />
                  Assign to Member
                </button>
              </div>

              <div className="mt-auto flex flex-col gap-1.5 rounded-[12px] border border-line-subtle bg-subtle px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-secondary">
                {item.isReturnable ? (
                  <p>Returnable items are issued through Assignment, not Stock Out.</p>
                ) : (
                  <p>Consumable items use Stock Out, not Assignment.</p>
                )}
                {!item.isActive ? (
                  <p>
                    Inactive items can be edited or reactivated, but stock actions are disabled.
                  </p>
                ) : null}
                {!isManager ? <p>Only Admins and Super Admins can change stock.</p> : null}
              </div>
            </section>
          </aside>
        </div>
      ) : null}

      {item && dialog ? (
        <StockCommandDialog
          key={dialog}
          kind={dialog}
          item={item}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
};

export const StockLevelIndicator = StockLevelChip;
