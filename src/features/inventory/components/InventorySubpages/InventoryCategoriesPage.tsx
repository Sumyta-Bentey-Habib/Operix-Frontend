"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import { inventoryCategoryApi } from "../../api/inventory-category.api";
import { useInventoryCategories } from "../../hooks/use-inventory-categories";
import { useInventoryCategory } from "../../hooks/use-inventory-category";
import type { InventoryCategory } from "../../types/inventory.types";
import { canManageInventoryCategories } from "../../types/inventory.types";
import { buildCreateCategoryPayload, buildUpdateCategoryPayload } from "../../utils/inventory-form";
import { formatInventoryNumber } from "../../utils/inventory-display";
import { getInventoryErrorMessage } from "../../utils/inventory-errors";
import {
  ArchiveIcon,
  CARD_CLASS,
  CheckCircleIcon,
  COMPACT_SECONDARY_BUTTON_CLASS,
  InventoryPagination,
  PlusIcon,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  StatusChip,
  TagIcon,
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
  SUBPAGE_ROOT_CLASS,
  TABLE_CELL_CLASS,
  TABLE_HEAD_CLASS,
  TableSkeleton,
} from "./InventorySubpageParts";

const CategoryStatusChip = ({ active }: { active: boolean }) => (
  <StatusChip
    tone={active ? "positive" : "neutral"}
    icon={active ? <CheckCircleIcon size={12} /> : <ArchiveIcon size={12} />}
  >
    {active ? "Active" : "Inactive"}
  </StatusChip>
);

const CategoryDialog = ({
  category,
  onClose,
  onSaved,
}: {
  category?: InventoryCategory;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (pending || !name.trim()) return;
    setPending(true);
    setError(null);
    try {
      if (category) {
        await inventoryCategoryApi.update(
          category.id,
          buildUpdateCategoryPayload(category, { name, description, isActive }),
        );
      } else {
        await inventoryCategoryApi.create(buildCreateCategoryPayload({ name, description }));
      }
      onSaved();
    } catch (saveError) {
      setError(getInventoryErrorMessage(saveError));
    } finally {
      setPending(false);
    }
  };

  return (
    <InventoryDialog
      title={category ? "Edit Category" : "Create Category"}
      description={
        category
          ? "Update the global Category master record used by Inventory Items."
          : "Add a global Category that Inventory Items can reference."
      }
      onClose={onClose}
      pending={pending}
      maxWidthClass="max-w-[520px]"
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

        <FormField
          label={
            <>
              Name <span className="text-critical">*</span>
            </>
          }
        >
          <input
            data-autofocus
            className={FORM_CONTROL_CLASS}
            maxLength={180}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>

        <FormField label="Description">
          <textarea
            className={FORM_TEXTAREA_CLASS}
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>

        {category ? (
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-[12px] font-medium text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="size-4 accent-[var(--primary-emerald)]"
            />
            Active
          </label>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className={SECONDARY_BUTTON_CLASS}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending || !name.trim()} className={PRIMARY_BUTTON_CLASS}>
            {pending ? "Saving..." : "Save Category"}
          </button>
        </div>
      </form>
    </InventoryDialog>
  );
};

export const InventoryCategoryList = () => {
  const { viewer } = useAuth();
  const hook = useInventoryCategories();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<InventoryCategory | null>(null);
  const canManage = canManageInventoryCategories(viewer);

  const { categories, meta, loading, error, refresh } = hook;
  const showInitialLoading = loading && categories.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && categories.length === 0;
  const showRows = !showError && categories.length > 0;

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[{ label: "Inventory", href: "/inventory" }, { label: "Categories" }]}
      />

      <InventoryPageHeader
        icon={<TagIcon size={19} />}
        title="Categories"
        description="Global Category master data for Inventory Items."
        actions={
          <>
            <Link href="/inventory" className={SECONDARY_BUTTON_CLASS}>
              <ArrowLeftIcon size={14} />
              Back to Inventory
            </Link>
            {canManage ? (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className={PRIMARY_BUTTON_CLASS}
              >
                <PlusIcon size={14} />
                Create Category
              </button>
            ) : null}
          </>
        }
      />

      <InventorySectionNav active="categories" />

      <section
        aria-label="Inventory categories"
        aria-busy={loading || undefined}
        className={`${CARD_CLASS} flex min-w-0 flex-1 flex-col overflow-hidden`}
      >
        <ListTableHeader
          title="Categories"
          countLabel={
            categories.length > 0
              ? `${formatInventoryNumber(meta.total ?? categories.length)} Categories`
              : null
          }
          actions={
            <RefreshActionButton
              label="Refresh"
              ariaLabel="Refresh categories"
              onClick={() => void refresh()}
              loading={loading}
            />
          }
        />

        {showInitialLoading ? <TableSkeleton label="Loading categories..." rows={6} /> : null}

        {showError ? (
          <InlineErrorState
            message={getInventoryErrorMessage(error)}
            onRetry={() => void refresh()}
          />
        ) : null}

        {showEmpty ? (
          <InlineEmptyState
            icon={<TagIcon size={20} />}
            title="No Categories"
            message="No Inventory Categories are available."
          />
        ) : null}

        {showRows ? (
          <>
            <div className="flex-1 overflow-x-auto">
              <table
                className={`w-full min-w-[820px] table-fixed border-collapse text-left transition-opacity ${
                  loading ? "opacity-60" : ""
                }`}
              >
                <caption className="sr-only">Inventory categories</caption>
                <colgroup>
                  <col className="w-[240px]" />
                  <col />
                  <col className="w-[110px]" />
                  <col className="w-[150px]" />
                  <col className="w-[150px]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-line bg-subtle">
                    <th scope="col" className={TABLE_HEAD_CLASS}>
                      Name
                    </th>
                    <th scope="col" className={TABLE_HEAD_CLASS}>
                      Description
                    </th>
                    <th scope="col" className={TABLE_HEAD_CLASS}>
                      Status
                    </th>
                    <th scope="col" className={TABLE_HEAD_CLASS}>
                      Updated
                    </th>
                    <th scope="col" className={`${TABLE_HEAD_CLASS} text-right`}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {categories.map((category) => (
                    <tr
                      key={category.id}
                      data-category-row={category.id}
                      className="transition-colors hover:bg-hover"
                    >
                      <td className={TABLE_CELL_CLASS}>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="grid size-8 shrink-0 place-items-center rounded-[9px] border border-line bg-subtle text-ink-secondary"
                          >
                            <TagIcon size={14} />
                          </span>
                          <div className="min-w-0">
                            <p
                              className="truncate text-[12.5px] font-semibold text-ink"
                              title={category.name}
                            >
                              {category.name}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[10.5px] text-ink-muted">
                              {obfuscateId(category.id, "CAT")}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={TABLE_CELL_CLASS}>
                        <p
                          className="line-clamp-2 text-[12px] leading-snug text-ink-secondary"
                          title={category.description ?? undefined}
                        >
                          {category.description?.trim() || "—"}
                        </p>
                      </td>
                      <td className={TABLE_CELL_CLASS}>
                        <CategoryStatusChip active={category.isActive} />
                      </td>
                      <td className={TABLE_CELL_CLASS}>
                        <span
                          className="block truncate text-[11px] text-ink-muted"
                          title={formatDisplayDate(category.updatedAt)}
                        >
                          {formatDisplayDate(category.updatedAt)}
                        </span>
                      </td>
                      <td className={`${TABLE_CELL_CLASS} text-right`}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/inventory/categories/${category.id}`}
                            aria-label={`View ${category.name}`}
                            className={COMPACT_SECONDARY_BUTTON_CLASS}
                          >
                            View
                          </Link>
                          {canManage ? (
                            <button
                              type="button"
                              aria-label={`Edit ${category.name}`}
                              onClick={() => setEditing(category)}
                              className={COMPACT_SECONDARY_BUTTON_CLASS}
                            >
                              Edit
                            </button>
                          ) : null}
                        </div>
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
              itemLabel="categories"
            />
          </>
        ) : null}
      </section>

      {creating ? (
        <CategoryDialog
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            void refresh();
          }}
        />
      ) : null}

      {editing ? (
        <CategoryDialog
          key={editing.id}
          category={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
};

export const InventoryCategoryDetails = ({ categoryId }: { categoryId: string }) => {
  const { category, loading, error, refresh } = useInventoryCategory(categoryId);
  const showSkeleton = loading && !category;
  const showError = Boolean(error) && !loading;
  const showCategory = Boolean(category) && !loading && !error;

  return (
    <div className={SUBPAGE_ROOT_CLASS}>
      <InventoryBreadcrumb
        items={[
          { label: "Inventory", href: "/inventory" },
          { label: "Categories", href: "/inventory/categories" },
          { label: category?.name ?? "Category" },
        ]}
      />

      <InventoryPageHeader
        icon={<TagIcon size={19} />}
        title={category?.name ?? "Category"}
        meta={category ? <CategoryStatusChip active={category.isActive} /> : null}
        description="Global Inventory Category master data."
        actions={
          <Link href="/inventory/categories" className={SECONDARY_BUTTON_CLASS}>
            <ArrowLeftIcon size={14} />
            Back to Categories
          </Link>
        }
      />

      {showSkeleton ? (
        <section className={`${CARD_CLASS} p-4`} aria-busy="true">
          <span role="status" aria-live="polite" className="sr-only">
            Loading category...
          </span>
          <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
            <span className="block h-3 w-28 rounded bg-subtle" />
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3].map((field) => (
                <span key={field} className="block h-16 rounded-[12px] bg-subtle" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {showError ? (
        <section className={CARD_CLASS} aria-label="Category error">
          <InlineErrorState
            message={getInventoryErrorMessage(error)}
            onRetry={() => void refresh()}
          />
        </section>
      ) : null}

      {showCategory && category ? (
        <section
          aria-labelledby="category-details-heading"
          className={`${CARD_CLASS} flex min-w-0 flex-col gap-3 p-4`}
        >
          <div>
            <h2 id="category-details-heading" className="text-[13px] font-semibold text-ink">
              Category Information
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
              Global Category record available to Inventory Items
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <DetailField label="Category Reference">
              <span className="font-mono text-[11.5px] font-medium text-ink-secondary">
                {obfuscateId(category.id, "CAT")}
              </span>
            </DetailField>
            <DetailField label="Status">
              <CategoryStatusChip active={category.isActive} />
            </DetailField>
            <DetailField label="Updated">{formatDisplayDate(category.updatedAt)}</DetailField>
            <DetailField label="Created">{formatDisplayDate(category.createdAt)}</DetailField>
            <DetailField label="Description" className="sm:col-span-2 lg:col-span-3">
              <span className="font-normal leading-relaxed text-ink-secondary">
                {category.description?.trim() || "—"}
              </span>
            </DetailField>
          </div>
        </section>
      ) : null}
    </div>
  );
};
