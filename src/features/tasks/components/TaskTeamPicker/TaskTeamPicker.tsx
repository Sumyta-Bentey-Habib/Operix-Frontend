"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { useTeams } from "@/features/teams/hooks/use-teams";
import type { Team } from "@/features/teams/types/team.types";

/** Compact trigger: the same 36px height as a select, so a long Team list costs one row. */
const TRIGGER =
  "flex h-9 w-full items-center justify-between gap-2 rounded-[9px] border border-line bg-field px-3 text-left text-[12.5px] font-medium text-ink outline-none transition focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20";
const TRIGGER_PLACEHOLDER = "truncate text-ink-muted";
const POPOVER =
  "absolute inset-x-0 z-30 flex max-h-60 flex-col gap-1 overflow-y-auto rounded-[10px] border border-line bg-elevated p-1 shadow-[0_16px_36px_rgba(0,0,0,0.45)] scrollbar-thin";

const OPTION_BASE =
  "group relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-emerald)] disabled:cursor-not-allowed disabled:opacity-50";
const OPTION_IDLE =
  "border-[var(--border-default)] bg-[var(--bg-card-subtle)] hover:-translate-y-px hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] hover:shadow-[var(--card-shadow)]";
const OPTION_ACTIVE =
  "border-[var(--primary-emerald)] bg-[var(--primary-emerald-light)] shadow-[0_0_0_1px_var(--primary-emerald),0_4px_14px_var(--primary-emerald-glow)]";

/** Dense row used by the Create Task form; the card variant stays the default. */
const ROW_BASE =
  "group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-emerald)] disabled:cursor-not-allowed disabled:opacity-50";
const ROW_IDLE =
  "border-transparent hover:border-[var(--border-default)] hover:bg-[var(--bg-card-hover)]";
const ROW_ACTIVE = "border-[var(--primary-emerald)] bg-[var(--primary-emerald-light)]";

const TeamIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export interface TaskTeamPickerProps {
  selectedTeamId: string;
  selectedTeam?: Team | null;
  onSelect: (team: Team) => void;
  onClear?: () => void;
  /**
   * `card` (default) keeps the verbose Team card. `row` is the compact inline
   * list. `compact` collapses the list behind a 36px trigger and opens a
   * floating popover, which is what lets Create Task fit one desktop screen.
   */
  variant?: "card" | "row" | "compact";
  /** Accessible name for the compact trigger. */
  label?: string;
  /** Resting copy for the compact trigger. */
  placeholder?: string;
}

export const TaskTeamPicker = ({
  selectedTeamId,
  selectedTeam = null,
  onSelect,
  onClear,
  variant = "card",
  label = "Target Team",
  placeholder = "Select a team",
}: TaskTeamPickerProps) => {
  const { teams, meta, loading, error, setPage, refresh } = useTeams();
  const [open, setOpen] = useState(false);
  // A list opened near the bottom of the viewport must render upward, otherwise
  // its last rows sit below the fold with no way to reach them.
  const [dropUp, setDropUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const select = (team: Team) => {
    if (team.id === selectedTeamId && onClear) {
      onClear();
    } else {
      onSelect(team);
    }
    setOpen(false);
    // The chosen option unmounts, so return focus to the trigger instead of <body>.
    triggerRef.current?.focus();
  };

  const rowList = (
    <div className="flex max-h-55 flex-col gap-0.5 overflow-y-auto rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-input)] p-1 scrollbar-thin">
      {teams.map((team) => {
        const active = team.id === selectedTeamId;
        return (
          <button
            type="button"
            key={team.id}
            aria-pressed={active}
            className={`${ROW_BASE} ${active ? ROW_ACTIVE : ROW_IDLE}`}
            onClick={() => select(team)}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-[7px] bg-[var(--primary-emerald-light)] text-[var(--primary-emerald)]">
                <TeamIcon />
              </span>
              <span className="truncate text-[12px] font-semibold text-[var(--text-primary)]">
                {team.name}
              </span>
            </span>
            {active && (
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--primary-emerald)] text-[0.6rem] font-black text-[var(--text-on-primary)]">
                ✓
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  if (variant === "compact") {
    const currentValue = selectedTeam?.name ?? null;
    const triggerText = loading
      ? "Loading Teams..."
      : error
        ? "Unable to load Teams"
        : !currentValue
          ? placeholder
          : null;

    return (
      <div
        ref={wrapRef}
        className="relative min-w-0"
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.stopPropagation();
            setOpen(false);
            triggerRef.current?.focus();
          }
        }}
      >
        <button
          ref={triggerRef}
          type="button"
          className={TRIGGER}
          aria-label={`${label}: ${currentValue ?? (loading ? "loading" : placeholder)}`}
          aria-expanded={open}
          aria-controls={popoverId}
          onClick={() => {
            if (!open) {
              const rect = triggerRef.current?.getBoundingClientRect();
              setDropUp(Boolean(rect && rect.bottom + 264 > window.innerHeight));
            }
            setOpen((value) => !value);
          }}
        >
          <span className="flex min-w-0 items-center gap-2">
            <TeamIcon />
            {currentValue ? (
              <span className="truncate">{currentValue}</span>
            ) : (
              <span className={TRIGGER_PLACEHOLDER}>{triggerText}</span>
            )}
          </span>
          <ChevronDownIcon
            size={14}
            className={`shrink-0 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div
            id={popoverId}
            className={`${POPOVER} ${dropUp ? "bottom-full mb-1" : "top-full mt-1"}`}
          >
            {loading && <LoadingState message="Loading Teams..." />}
            {error && !loading && (
              <ErrorState message="Unable to load Teams." onRetry={() => void refresh()} />
            )}
            {!loading && !error && teams.length === 0 && (
              <EmptyState
                title="No Teams on this page"
                message="No Teams are available for selection."
              />
            )}
            {!loading && !error && teams.length > 0 && rowList}
            {!loading && !error && meta.totalPages > 1 && (
              <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {loading && <LoadingState message="Loading Teams..." />}
      {error && !loading && (
        <ErrorState message="Unable to load Teams." onRetry={() => void refresh()} />
      )}
      {!loading && !error && teams.length === 0 && (
        <EmptyState title="No Teams on this page" message="No Teams are available for selection." />
      )}
      {!loading && !error && teams.length > 0 && (
        <>
          {variant === "row" ? (
            rowList
          ) : (
            <div className="flex max-h-55 flex-col gap-2.5 overflow-y-auto pr-1 scrollbar-thin">
              {teams.map((team) => {
                const active = team.id === selectedTeamId;
                return (
                  <button
                    type="button"
                    key={team.id}
                    aria-pressed={active}
                    className={`${OPTION_BASE} ${active ? OPTION_ACTIVE : OPTION_IDLE}`}
                    onClick={() => select(team)}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 ${
                          active
                            ? "border-(--primary-emerald) bg-(--primary-emerald) text-(--text-on-primary)"
                            : "border-(--border-subtle) bg-(--bg-card) text-(--text-muted) group-hover:border-(--border-hover) group-hover:text-(--text-primary)"
                        }`}
                      >
                        <TeamIcon />
                      </span>
                      <strong className="text-sm font-bold text-(--text-primary)">
                        {team.name}
                      </strong>
                    </div>
                    {active && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-(--primary-emerald) text-[0.7rem] font-black text-(--text-on-primary)">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {meta.totalPages > 1 && (
            <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
          )}
        </>
      )}
    </div>
  );
};
