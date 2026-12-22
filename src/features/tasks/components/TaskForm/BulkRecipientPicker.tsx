"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons/SearchIcon";
import { taskApi } from "../../api/task.api";
import type { BulkRecipientOption } from "../../types/task.types";
import { taskField, taskHelper, taskInput, taskLabel } from "./task-form-surface";

export interface BulkRecipientPickerProps {
  scope: "TEAM" | "GLOBAL";
  teamId: string | null;
  selected: BulkRecipientOption[];
  onChange: (next: BulkRecipientOption[]) => void;
  disabled?: boolean;
}

const roleLabel = (role: BulkRecipientOption["role"]) => (role === "ADMIN" ? "Admin" : "Member");

/**
 * Searchable multi-select for Selected Individuals targeting. Options come from
 * the backend's authorized, bounded recipient directory; creation revalidates
 * every selected public id inside its transaction.
 */
export const BulkRecipientPicker = ({
  scope,
  teamId,
  selected,
  onChange,
  disabled = false,
}: BulkRecipientPickerProps) => {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<BulkRecipientOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const selectedIds = new Set(selected.map((item) => item.id));
  const canSearch = scope === "GLOBAL" || Boolean(teamId);

  useEffect(() => {
    if (!canSearch) return;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void taskApi
        .getRecipientOptions(
          {
            scope,
            ...(scope === "TEAM" && teamId ? { teamId } : {}),
            ...(query.trim() ? { q: query.trim() } : {}),
          },
          { signal: controller.signal },
        )
        .then((next) => {
          if (controller.signal.aborted || requestIdRef.current !== requestId) return;
          setOptions(next);
        })
        .catch((fetchError: unknown) => {
          if (controller.signal.aborted || requestIdRef.current !== requestId) return;
          setOptions([]);
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Recipient options could not be loaded.",
          );
        })
        .finally(() => {
          if (requestIdRef.current === requestId && !controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 200);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [canSearch, query, scope, teamId]);

  const toggle = (option: BulkRecipientOption) => {
    if (disabled) return;
    if (selectedIds.has(option.id)) {
      onChange(selected.filter((item) => item.id !== option.id));
      return;
    }
    onChange([...selected, option]);
  };

  if (!canSearch) {
    return (
      <div className={taskField}>
        <span className={taskLabel}>Selected Individuals</span>
        <p className={taskHelper}>Select a Team before choosing individual recipients.</p>
      </div>
    );
  }

  return (
    <div className={taskField}>
      <label htmlFor={searchId} className={taskLabel}>
        Selected Individuals
        <span className="ml-1 font-normal text-ink-secondary">({selected.length} selected)</span>
      </label>

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected recipients">
          {selected.map((item) => (
            <li
              key={item.id}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-brand/35 bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-ink"
            >
              <span className="min-w-0 truncate">
                {item.name} · {roleLabel(item.role)}
                {item.team ? ` · ${item.team.name}` : ""}
              </span>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                className="shrink-0 rounded-full px-1 text-ink-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
                onClick={() =>
                  !disabled && onChange(selected.filter((entry) => entry.id !== item.id))
                }
                disabled={disabled}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted"
        >
          <SearchIcon size={14} />
        </span>
        <input
          id={searchId}
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search active Members and Admins by name or email"
          className={`${taskInput} h-9 pl-8`}
        />
      </div>

      <div
        className="max-h-48 min-w-0 overflow-auto rounded-[9px] border border-line bg-field/60"
        role="group"
        aria-label="Eligible individual recipients"
      >
        {loading ? (
          <p className="m-0 px-3 py-2.5 text-[11.5px] text-ink-secondary" role="status">
            Loading recipients...
          </p>
        ) : error ? (
          <p className="m-0 px-3 py-2.5 text-[11.5px] font-medium text-critical" role="alert">
            {error}
          </p>
        ) : options.length === 0 ? (
          <p className="m-0 px-3 py-2.5 text-[11.5px] text-ink-secondary">
            No eligible recipients match this search.
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-line-subtle p-0">
            {options.map((option) => {
              const checked = selectedIds.has(option.id);
              return (
                <li key={option.id}>
                  <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2 text-[12px] leading-snug hover:bg-hover">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggle(option)}
                      className="mt-0.5 size-3.5 accent-(--primary-emerald)"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink wrap-anywhere">
                        {option.name}
                      </span>
                      <span className="block text-[11px] text-ink-secondary">
                        {roleLabel(option.role)}
                        {option.designation ? ` · ${option.designation}` : ""}
                        {option.team ? ` · ${option.team.name}` : " · No Team"}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className={taskHelper}>
        Active Members and Admins are searchable. Every selected recipient is revalidated when you
        create the Task.
      </p>
    </div>
  );
};
