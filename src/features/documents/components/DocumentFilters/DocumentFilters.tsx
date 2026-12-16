"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { DocumentFilterState } from "../../types/document.types";
import {
  CARD_CLASS,
  DocumentSelectField,
  FIELD_CONTROL_CLASS,
  FilterIcon,
  HistoryIcon,
  PRIMARY_BUTTON_CLASS,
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
    className={`${CARD_CLASS} flex min-w-0 flex-wrap items-end gap-2.5 p-2`}
    onSubmit={(event) => {
      event.preventDefault();
      onApply();
    }}
  >
    <label className="min-w-[220px] flex-1 basis-[270px]">
      <span className="sr-only">Search</span>
      <span className="relative block">
        <SearchIcon
          size={15}
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted"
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
      icon={<FilterIcon size={13} />}
      className="min-w-[138px] flex-1 basis-[150px] max-w-[210px]"
    >
      <option value="">All sources</option>
      <option value="TASK_ATTACHMENT">Task</option>
      <option value="SUBMISSION_ATTACHMENT">Submission</option>
    </DocumentSelectField>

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
      icon={<HistoryIcon size={13} />}
      className="min-w-[138px] flex-1 basis-[150px] max-w-[210px]"
    >
      <option value="CREATED_AT_DESC">Newest first</option>
      <option value="CREATED_AT_ASC">Oldest first</option>
    </DocumentSelectField>

    <div className="ml-auto flex shrink-0 items-center gap-2">
      <button type="submit" className={PRIMARY_BUTTON_CLASS}>
        Apply
      </button>
      <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onReset}>
        Reset
      </button>
    </div>
  </form>
);
