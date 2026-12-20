"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { DocumentFilterState } from "../../types/document.types";
import {
  DocumentSelectField,
  FIELD_CONTROL_CLASS,
  FilterIcon,
  GHOST_BUTTON_CLASS,
  HistoryIcon,
  SearchIcon,
  SECONDARY_BUTTON_CLASS,
} from "../DocumentsPage/DocumentsWorkspaceParts";

export interface DocumentFiltersProps {
  filters: DocumentFilterState;
  onChange: Dispatch<SetStateAction<DocumentFilterState>>;
  onApply: () => void;
  onReset: () => void;
  children?: ReactNode;
}

export const DocumentFilters = ({
  filters,
  onChange,
  onApply,
  onReset,
  children,
}: DocumentFiltersProps) => (
  <form
    aria-label="Document filters"
    className="flex min-w-0 shrink-0 flex-wrap items-center gap-2"
    onSubmit={(event) => {
      event.preventDefault();
      onApply();
    }}
  >
    <label className="min-w-[180px] flex-[1.8] basis-[190px]">
      <span className="sr-only">Search</span>
      <span className="relative block">
        <SearchIcon
          size={14}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
        />
        <input
          aria-label="Search"
          type="search"
          className={`${FIELD_CONTROL_CLASS} pl-8`}
          placeholder="Search by file name"
          value={filters.search}
          onChange={(event) => onChange((current) => ({ ...current, search: event.target.value }))}
        />
      </span>
    </label>

    <DocumentSelectField
      label="Source"
      value={filters.source}
      onChange={(value) =>
        onChange((current) => ({
          ...current,
          source: value as DocumentFilterState["source"],
        }))
      }
      options={[
        { value: "", label: "All sources" },
        { value: "TASK_ATTACHMENT", label: "Task" },
        { value: "SUBMISSION_ATTACHMENT", label: "Submission" },
      ]}
      icon={<FilterIcon size={13} />}
      className="min-w-[124px] flex-1 basis-[112px]"
    />

    {children}

    <DocumentSelectField
      label="Sort"
      value={filters.sort}
      onChange={(value) =>
        onChange((current) => ({
          ...current,
          sort: value as DocumentFilterState["sort"],
        }))
      }
      options={[
        { value: "CREATED_AT_DESC", label: "Newest first" },
        { value: "CREATED_AT_ASC", label: "Oldest first" },
      ]}
      icon={<HistoryIcon size={13} />}
      className="min-w-[134px] flex-1 basis-[120px]"
    />

    <div className="ml-auto flex shrink-0 items-center gap-1.5">
      <button type="submit" className={SECONDARY_BUTTON_CLASS}>
        Apply
      </button>
      <button type="button" className={GHOST_BUTTON_CLASS} onClick={onReset}>
        Reset
      </button>
    </div>
  </form>
);
