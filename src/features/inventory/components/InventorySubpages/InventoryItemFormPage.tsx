"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TaskTeamPicker } from "@/features/tasks/components/TaskTeamPicker/TaskTeamPicker";
import { inventoryItemApi } from "../../api/inventory-item.api";
import { useInventoryCategories } from "../../hooks/use-inventory-categories";
import { useInventoryItem } from "../../hooks/use-inventory-item";
import type { InventoryItem, InventoryItemFormValues } from "../../types/inventory.types";
import { formatInventoryNumber } from "../../utils/inventory-display";
import { getInventoryErrorMessage } from "../../utils/inventory-errors";
import {
  buildCreateItemPayload,
  buildUpdateItemPayload,
  itemToFormValues,
  validateNonNegativeInteger,
} from "../../utils/inventory-form";
import {
  BoxIcon,
  CARD_CLASS,
  CheckCircleIcon,
  COMPACT_SECONDARY_BUTTON_CLASS,
  PlusIcon,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TagIcon,
  TeamIcon,
} from "../InventoryLanding/InventoryLandingParts";
import {
  ArrowLeftIcon,
  FormField,
  FormSelect,
  FORM_CONTROL_CLASS,
  FORM_LABEL_CLASS,
  FORM_TEXTAREA_CLASS,
  InlineErrorState,
  InventoryBreadcrumb,
  InventoryPageHeader,
  PencilIcon,
  SectionHeading,
  SUBPAGE_ROOT_CLASS,
} from "./InventorySubpageParts";

const ToggleChip = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) => (
  <label
    className={[
      "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-3",
      "text-[12px] font-medium transition-colors",
      checked
        ? "border-brand/35 bg-brand-soft text-brand"
        : "border-line bg-field text-ink-secondary hover:bg-hover",
    ].join(" ")}
  >
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className="size-4 accent-[var(--primary-emerald)]"
    />
    {label}
  </label>
);

const InventoryCategorySelect = ({
  value,
  onChange,
  selectedCategoryName,
}: {
  value: string;
  onChange: (value: string) => void;
  selectedCategoryName?: string;
}) => {
  const { categories, meta, loading, error, setPage, refresh } = useInventoryCategories(1, 100);
  const hasSelected = categories.some((category) => category.id === value);

  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <span className={FORM_LABEL_CLASS}>Category</span>
      <FormSelect
        ariaLabel="Category"
        value={value}
        onChange={onChange}
        disabled={loading}
        options={[
          { value: "", label: "No Category" },
          ...(value && !hasSelected && !loading
            ? [{ value, label: selectedCategoryName ?? value }]
            : []),
          ...categories.map((category) => ({
            value: category.id,
            label: `${category.name}${!category.isActive ? " (inactive)" : ""}`,
            disabled: !category.isActive,
          })),
        ]}
      />
      {meta.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-ink-secondary">
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous category page"
              className={COMPACT_SECONDARY_BUTTON_CLASS}
              disabled={loading || meta.page <= 1}
              onClick={() => setPage(meta.page - 1)}
            >
              Prev
            </button>
            <button
              type="button"
              aria-label="Next category page"
              className={COMPACT_SECONDARY_BUTTON_CLASS}
              disabled={loading || meta.page >= meta.totalPages}
              onClick={() => setPage(meta.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span role="alert" className="text-[11px] font-medium text-critical">
            Unable to load Category options.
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

const InventoryItemForm = ({
  item,
  onSubmit,
  pending,
  error,
}: {
  item?: InventoryItem | null;
  onSubmit: (values: InventoryItemFormValues) => void;
  pending: boolean;
  error: string | null;
}) => {
  const [values, setValues] = useState<InventoryItemFormValues>(() => itemToFormValues(item));
  const [selectedTeamName, setSelectedTeamName] = useState(item?.team.name ?? "");
  const editMode = Boolean(item);

  const openingQuantityError = editMode
    ? null
    : validateNonNegativeInteger(values.openingQuantity, "Opening quantity");
  const lowStockThresholdError = validateNonNegativeInteger(
    values.lowStockThreshold,
    "Low stock threshold",
  );
  const validation = openingQuantityError ?? lowStockThresholdError;
  const missingRequired =
    !values.name.trim() || (!editMode && (!values.teamId.trim() || !values.sku.trim()));
  const canSubmit = !pending && !validation && !missingRequired;

  const update = (patch: Partial<InventoryItemFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  return (
    <form
      className="flex min-w-0 flex-1 flex-col gap-3.5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        onSubmit(values);
      }}
    >
      {error ? (
        <p
          role="alert"
          className="rounded-[12px] border border-critical/35 bg-critical/10 px-3.5 py-3 text-[12.5px] leading-snug text-critical"
        >
          {error}
        </p>
      ) : null}

      <div className="grid min-w-0 gap-3.5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-3.5 xl:order-2">
          <section
            aria-labelledby="item-team-heading"
            className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
          >
            <SectionHeading
              titleId="item-team-heading"
              icon={<TeamIcon size={15} />}
              title={editMode ? "Team Ownership" : "Team Ownership *"}
              description={
                editMode
                  ? "The organizational Team that manages this Inventory item."
                  : "Select the organizational Team responsible for this Inventory item."
              }
            />

            {editMode ? (
              <FormField label="Owning Team">
                <input
                  className={FORM_CONTROL_CLASS}
                  value={item?.team.name ?? ""}
                  readOnly
                  disabled
                />
              </FormField>
            ) : values.teamId && selectedTeamName ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-brand/30 bg-brand-soft px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-brand/20 bg-elevated text-brand"
                  >
                    <TeamIcon size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-ink">
                      {selectedTeamName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">Selected owning Team</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={COMPACT_SECONDARY_BUTTON_CLASS}
                  onClick={() => {
                    update({ teamId: "" });
                    setSelectedTeamName("");
                  }}
                >
                  Change Team
                </button>
              </div>
            ) : (
              <div className="min-w-0">
                <TaskTeamPicker
                  selectedTeamId={values.teamId}
                  onSelect={(team) => {
                    update({ teamId: team.id });
                    setSelectedTeamName(team.name);
                  }}
                />
              </div>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-3.5 xl:order-1">
          <section
            aria-labelledby="item-general-heading"
            className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
          >
            <SectionHeading
              titleId="item-general-heading"
              icon={<BoxIcon size={15} />}
              title="General Information"
              description="Specify the item name, unique SKU identifier and optional description."
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={
                  <>
                    Item Name <span className="text-critical">*</span>
                  </>
                }
              >
                <input
                  data-autofocus
                  required
                  className={FORM_CONTROL_CLASS}
                  placeholder="e.g. Dell UltraSharp 27 Monitor"
                  maxLength={180}
                  value={values.name}
                  onChange={(event) => update({ name: event.target.value })}
                />
              </FormField>

              {editMode ? (
                <FormField label="SKU">
                  <input
                    className={FORM_CONTROL_CLASS}
                    value={item?.sku ?? "—"}
                    readOnly
                    disabled
                  />
                </FormField>
              ) : (
                <FormField
                  label={
                    <>
                      SKU Code <span className="text-critical">*</span>
                    </>
                  }
                >
                  <input
                    required
                    className={FORM_CONTROL_CLASS}
                    placeholder="e.g. IT-MON-27-01"
                    maxLength={80}
                    value={values.sku}
                    onChange={(event) => update({ sku: event.target.value })}
                  />
                </FormField>
              )}
            </div>

            <FormField label="Description">
              <textarea
                className={FORM_TEXTAREA_CLASS}
                placeholder="Enter item specifications, serial tracking notes, or handling instructions..."
                maxLength={2000}
                value={values.description}
                onChange={(event) => update({ description: event.target.value })}
              />
            </FormField>
          </section>

          <section
            aria-labelledby="item-stock-heading"
            className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
          >
            <SectionHeading
              titleId="item-stock-heading"
              icon={<TagIcon size={15} />}
              title="Stock & Classification"
              description="Configure stock thresholds, Category and custody rules."
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <InventoryCategorySelect
                value={values.categoryId}
                onChange={(categoryId) => update({ categoryId })}
                selectedCategoryName={item?.category?.name}
              />
              <FormField label="Low Stock Alert Threshold" error={lowStockThresholdError}>
                <input
                  className={FORM_CONTROL_CLASS}
                  placeholder="e.g. 5"
                  inputMode="numeric"
                  value={values.lowStockThreshold}
                  onChange={(event) => update({ lowStockThreshold: event.target.value })}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {editMode ? (
                <FormField label="Current Available Quantity">
                  <input
                    className={FORM_CONTROL_CLASS}
                    value={formatInventoryNumber(item?.quantity ?? 0)}
                    readOnly
                    disabled
                  />
                </FormField>
              ) : (
                <FormField label="Opening Quantity" error={openingQuantityError}>
                  <input
                    className={FORM_CONTROL_CLASS}
                    placeholder="e.g. 10"
                    inputMode="numeric"
                    value={values.openingQuantity}
                    onChange={(event) => update({ openingQuantity: event.target.value })}
                  />
                </FormField>
              )}

              <div className="flex min-w-0 flex-wrap items-end gap-2 sm:pt-6">
                <ToggleChip
                  checked={values.isReturnable}
                  onChange={(isReturnable) => update({ isReturnable })}
                  label="Returnable Item (Assigned to members)"
                />
                {editMode ? (
                  <ToggleChip
                    checked={values.isActive}
                    onChange={(isActive) => update({ isActive })}
                    label="Active Status"
                  />
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </div>

      <div
        className={`${CARD_CLASS} flex flex-col-reverse gap-2 p-4 sm:flex-row sm:items-center sm:justify-between`}
      >
        <p className="text-[11.5px] text-ink-muted">
          Fields marked <span className="font-semibold text-critical">*</span> are required.
        </p>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            className={SECONDARY_BUTTON_CLASS}
            href={editMode ? `/inventory/items/${item?.id}` : "/inventory"}
          >
            Cancel
          </Link>
          <button type="submit" disabled={!canSubmit} className={PRIMARY_BUTTON_CLASS}>
            {editMode ? <CheckCircleIcon size={14} /> : <PlusIcon size={14} />}
            {pending ? "Saving..." : editMode ? "Save Item" : "Create Item"}
          </button>
        </div>
      </div>
    </form>
  );
};

const FormSkeleton = () => (
  <div role="status" aria-live="polite" className={`${CARD_CLASS} p-4`}>
    <span className="sr-only">Loading item...</span>
    <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
      <span className="block h-3 w-28 rounded bg-subtle" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((field) => (
          <span key={field} className="block h-10 rounded-[9px] bg-subtle" />
        ))}
      </div>
      <span className="mt-3 block h-24 rounded-[9px] bg-subtle" />
    </div>
  </div>
);

export const InventoryItemCreate = () => {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (values: InventoryItemFormValues) => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const item = await inventoryItemApi.create(buildCreateItemPayload(values));
      router.replace(`/inventory/items/${item.id}`);
    } catch (submitError) {
      setError(getInventoryErrorMessage(submitError));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[{ label: "Inventory", href: "/inventory" }, { label: "New Item" }]}
      />
      <InventoryPageHeader
        icon={<PlusIcon size={19} />}
        title="New Item"
        description="Create an Inventory item for an owning Team. Opening quantity is recorded by the create command only; no extra Stock In request is sent."
        actions={
          <Link href="/inventory" className={SECONDARY_BUTTON_CLASS}>
            <ArrowLeftIcon size={14} />
            Back to Inventory
          </Link>
        }
      />
      <InventoryItemForm onSubmit={submit} pending={pending} error={error} />
    </div>
  );
};

export const InventoryItemEdit = ({ itemId }: { itemId: string }) => {
  const router = useRouter();
  const { item, loading, error, refresh } = useInventoryItem(itemId);
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = async (values: InventoryItemFormValues) => {
    if (!item || pending) return;
    const payload = buildUpdateItemPayload(item, values);
    if (Object.keys(payload).length === 0) {
      router.replace(`/inventory/items/${item.id}`);
      return;
    }

    setPending(true);
    setSaveError(null);
    try {
      const updated = await inventoryItemApi.update(item.id, payload);
      router.replace(`/inventory/items/${updated.id}`);
    } catch (submitError) {
      setSaveError(getInventoryErrorMessage(submitError));
    } finally {
      setPending(false);
    }
  };

  const showSkeleton = loading && !item;
  const showError = Boolean(error) && !loading;
  const showForm = Boolean(item) && !loading && !error;

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[
          { label: "Inventory", href: "/inventory" },
          { label: item?.name ?? "Item", href: `/inventory/items/${itemId}` },
          { label: "Edit Item" },
        ]}
      />
      <InventoryPageHeader
        icon={<PencilIcon size={19} />}
        title={item?.name ?? "Edit Item"}
        description="Update item details, reorder level and classification."
        actions={
          <Link href={`/inventory/items/${itemId}`} className={SECONDARY_BUTTON_CLASS}>
            <ArrowLeftIcon size={14} />
            Back to Item
          </Link>
        }
      />

      {showSkeleton ? <FormSkeleton /> : null}
      {showError ? (
        <section className={CARD_CLASS} aria-label="Item error">
          <InlineErrorState
            message={getInventoryErrorMessage(error)}
            onRetry={() => void refresh()}
          />
        </section>
      ) : null}
      {showForm && item ? (
        <InventoryItemForm
          key={item.id}
          item={item}
          onSubmit={submit}
          pending={pending}
          error={saveError}
        />
      ) : null}
    </div>
  );
};
