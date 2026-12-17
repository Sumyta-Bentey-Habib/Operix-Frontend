"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon, SearchIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { UserIdentity, UserStatusBadge } from "@/features/user-management";
import { useMembers } from "@/features/members/hooks/use-members";
import type { Member } from "@/features/members/types/member.types";

const OPTION_BASE =
  "group relative flex w-full cursor-pointer flex-col items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-emerald)] disabled:cursor-not-allowed disabled:opacity-50";
const OPTION_IDLE =
  "border-[var(--border-default)] bg-[var(--bg-card-subtle)] hover:-translate-y-px hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] hover:shadow-[var(--card-shadow)]";
const OPTION_ACTIVE =
  "border-[var(--primary-emerald)] bg-[var(--primary-emerald-light)] shadow-[0_0_0_1px_var(--primary-emerald),0_4px_14px_var(--primary-emerald-glow)]";

/** Dense row used by the Create Task form; the card variant stays the default. */
const ROW_BASE =
  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-emerald)] disabled:cursor-not-allowed disabled:opacity-50";
const ROW_IDLE =
  "border-transparent hover:border-[var(--border-default)] hover:bg-[var(--bg-card-hover)]";
const ROW_ACTIVE = "border-[var(--primary-emerald)] bg-[var(--primary-emerald-light)]";

/** Compact trigger: the same 36px height as a select. */
const TRIGGER =
  "flex h-9 w-full items-center justify-between gap-2 rounded-[9px] border border-line bg-field px-3 text-left text-[12.5px] font-medium text-ink outline-none transition focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20";
const TRIGGER_PLACEHOLDER = "truncate text-ink-muted";
const POPOVER =
  "absolute inset-x-0 z-30 flex max-h-60 flex-col gap-1 overflow-y-auto rounded-[10px] border border-line bg-elevated p-1 shadow-[0_16px_36px_rgba(0,0,0,0.45)] scrollbar-thin";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

const assignmentSubtitleOf = (member: Member, teamName?: string | null) => {
  const primary = member.designation?.trim() || "Member";
  const secondary = teamName?.trim() || member.employeeId?.trim() || member.email?.trim() || "";
  return secondary ? `${primary} · ${secondary}` : primary;
};

export interface TaskAssigneePickerProps {
  selectedMemberId: string;
  selectedMember?: Member | null;
  /**
   * Optional Team public UUID. Passing it narrows the list to that Team's active
   * Members, which is what a Team bound Task accepts. The backend revalidates
   * eligibility on submit, so this is a display filter only.
   */
  teamId?: string | null;
  /**
   * Optional Team display name for the assignment variant. Only pass this
   * when the list is scoped to that Team (the Member list contract omits the
   * Team name); it lets candidate rows show real Team context.
   */
  teamName?: string | null;
  requireActive?: boolean;
  onSelect: (member: Member) => void;
  onClear?: () => void;
  /**
   * `card` (default) keeps the verbose Member card used by filters. `row` is
   * the compact single-line list. `compact` hides the list behind a 36px
   * trigger so Create Task fits one desktop screen. `assignment` is the
   * dense, searchable page-local list used by the Task Assignment modal.
   */
  variant?: "card" | "row" | "compact" | "assignment";
  /** Accessible name for the compact trigger. */
  label?: string;
  /** Resting copy for the compact trigger. */
  placeholder?: string;
}

export const TaskAssigneePicker = ({
  selectedMemberId,
  selectedMember = null,
  teamId = null,
  teamName = null,
  requireActive = true,
  onSelect,
  onClear,
  variant = "card",
  label = "Assignee",
  placeholder = "Select a member",
}: TaskAssigneePickerProps) => {
  const { members, meta, loading, error, setPage, refresh } = useMembers(1, 20, teamId);
  const [open, setOpen] = useState(false);
  const [assignmentQuery, setAssignmentQuery] = useState("");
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

  const select = (member: Member) => {
    if (member.id === selectedMemberId && onClear) {
      onClear();
    } else {
      onSelect(member);
    }
    setOpen(false);
    // The chosen option unmounts, so return focus to the trigger instead of <body>.
    triggerRef.current?.focus();
  };

  const rowList = (
    <div className="flex max-h-55 flex-col gap-0.5 overflow-y-auto rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-input)] p-1 scrollbar-thin">
      {members.map((member) => {
        const disabled = requireActive && member.status !== "ACTIVE";
        const active = member.id === selectedMemberId;
        return (
          <button
            type="button"
            key={member.id}
            aria-pressed={active}
            className={`${ROW_BASE} ${active ? ROW_ACTIVE : ROW_IDLE}`}
            onClick={() => select(member)}
            disabled={disabled}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--primary-emerald-light)] text-[9.5px] font-bold text-[var(--primary-emerald)]"
              >
                {initialsOf(member.name)}
              </span>
              <span className="truncate text-[12px] font-semibold text-[var(--text-primary)]">
                {member.name}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {active && (
                <span className="flex size-4 items-center justify-center rounded-full bg-[var(--primary-emerald)] text-[0.6rem] font-black text-[var(--text-on-primary)]">
                  ✓
                </span>
              )}
              <UserStatusBadge status={member.status} />
            </span>
          </button>
        );
      })}
    </div>
  );

  if (variant === "assignment") {
    const normalizedQuery = assignmentQuery.trim().toLowerCase();
    const filteredMembers = normalizedQuery
      ? members.filter((member) =>
          [member.name, member.email, member.employeeId ?? "", member.designation ?? ""].some(
            (value) => value.toLowerCase().includes(normalizedQuery),
          ),
        )
      : members;

    return (
      <div className="flex w-full min-w-0 flex-col gap-2" data-assignment-picker="">
        <div className="relative">
          <SearchIcon
            size={14}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={assignmentQuery}
            onChange={(event) => setAssignmentQuery(event.target.value)}
            onKeyDown={(event) => {
              // The picker lives inside the assignment <form>; Enter in the
              // search field must filter, never implicitly submit an assignment.
              if (event.key === "Enter") event.preventDefault();
            }}
            aria-label="Search loaded Members"
            placeholder="Search members by name, email, or designation..."
            disabled={loading}
            className="h-9 w-full rounded-[9px] border border-line bg-field pr-3 pl-8 text-[12px] text-ink outline-none transition-colors placeholder:text-ink-muted focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-wait disabled:opacity-60"
          />
        </div>

        {normalizedQuery && meta.totalPages > 1 && !loading && !error && (
          <p className="m-0 text-[10px] leading-snug text-ink-muted">
            Filtering Members loaded on this page only.
          </p>
        )}

        {loading && <LoadingState message="Loading Members..." />}
        {error && !loading && (
          <ErrorState message="Unable to load Members." onRetry={() => void refresh()} />
        )}
        {!loading && !error && members.length === 0 && (
          <EmptyState
            title={teamId ? "No Members in this Team" : "No Members on this page"}
            message={
              teamId
                ? "This Team has no active Members available for assignment."
                : "No Members are available here."
            }
          />
        )}
        {!loading && !error && members.length > 0 && filteredMembers.length === 0 && (
          <div
            className="flex flex-col items-start gap-1.5 rounded-[10px] border border-dashed border-line bg-subtle px-3 py-3 text-[11.5px] leading-snug text-ink-secondary"
            role="status"
          >
            <p className="m-0">No loaded Members match “{assignmentQuery.trim()}”.</p>
            <button
              type="button"
              className="inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[10.5px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
              onClick={() => setAssignmentQuery("")}
            >
              Clear search
            </button>
          </div>
        )}
        {!loading && !error && filteredMembers.length > 0 && (
          <div
            className="flex max-h-[252px] flex-col gap-1 overflow-y-auto pr-0.5 scrollbar-thin"
            role="group"
            aria-label="Eligible Members"
          >
            {filteredMembers.map((member) => {
              const disabled = requireActive && member.status !== "ACTIVE";
              const active = member.id === selectedMemberId;
              return (
                <button
                  type="button"
                  key={member.id}
                  aria-pressed={active}
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[10px] border px-2.5 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-55 ${
                    active
                      ? "border-brand bg-brand-soft shadow-[0_0_0_1px_var(--primary-emerald-glow)] dark:bg-linear-to-r dark:from-brand/20 dark:to-brand-soft"
                      : "border-line bg-subtle hover:border-line-strong hover:bg-hover"
                  }`}
                  onClick={() => select(member)}
                  disabled={disabled}
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-8 shrink-0 place-items-center rounded-[8px] border text-[10.5px] font-bold ${
                      active
                        ? "border-brand/35 bg-brand/15 text-brand"
                        : "border-line-subtle bg-elevated text-ink-secondary"
                    }`}
                  >
                    {initialsOf(member.name)}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[12.5px] leading-tight font-bold text-ink">
                        {member.name}
                      </span>
                      {member.status !== "ACTIVE" && (
                        <span className="inline-flex h-4 shrink-0 items-center rounded-full border border-caution/35 bg-caution/10 px-1.5 text-[8.5px] leading-none font-bold uppercase text-caution">
                          {member.status}
                        </span>
                      )}
                    </span>
                    <span className="truncate text-[10.5px] leading-snug text-ink-secondary">
                      {assignmentSubtitleOf(member, teamName)}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mr-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${
                      active ? "border-brand" : "border-line-strong"
                    }`}
                  >
                    {active && <span className="size-2 rounded-full bg-brand" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {meta.totalPages > 1 && !loading && !error && (
          <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
        )}
      </div>
    );
  }

  if (variant === "compact") {
    const currentValue = selectedMember?.name ?? null;
    const triggerText = loading
      ? "Loading Members..."
      : error
        ? "Unable to load Members"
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
            {currentValue ? (
              <span
                aria-hidden="true"
                className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--primary-emerald-light)] text-[9px] font-bold text-[var(--primary-emerald)]"
              >
                {initialsOf(currentValue)}
              </span>
            ) : null}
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
            {loading && <LoadingState message="Loading Members..." />}
            {error && !loading && (
              <ErrorState message="Unable to load Members." onRetry={() => void refresh()} />
            )}
            {!loading && !error && members.length === 0 && (
              <EmptyState
                title={teamId ? "No Members in this Team" : "No Members on this page"}
                message={
                  teamId
                    ? "This Team has no active Members available for assignment."
                    : "No Members are available here."
                }
              />
            )}
            {!loading && !error && members.length > 0 && rowList}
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
      {loading && <LoadingState message="Loading Members..." />}
      {error && !loading && (
        <ErrorState message="Unable to load Members." onRetry={() => void refresh()} />
      )}
      {!loading && !error && members.length === 0 && (
        <EmptyState
          title={teamId ? "No Members in this Team" : "No Members on this page"}
          message={
            teamId
              ? "This Team has no active Members available for assignment."
              : "No Members are available here."
          }
        />
      )}
      {!loading && !error && members.length > 0 && (
        <>
          {variant === "row" ? (
            rowList
          ) : (
            <div className="flex max-h-55 flex-col gap-2.5 overflow-y-auto pr-1 scrollbar-thin">
              {members.map((member) => {
                const disabled = requireActive && member.status !== "ACTIVE";
                const active = member.id === selectedMemberId;
                return (
                  <button
                    type="button"
                    key={member.id}
                    aria-pressed={active}
                    className={`${OPTION_BASE} ${active ? OPTION_ACTIVE : OPTION_IDLE}`}
                    onClick={() => select(member)}
                    disabled={disabled}
                  >
                    <span className="flex w-full items-start justify-between gap-3">
                      <UserIdentity name={member.name} email={member.email} />
                      {active && (
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-(--primary-emerald) text-[0.7rem] font-black text-(--text-on-primary)">
                          ✓
                        </span>
                      )}
                    </span>
                    <span className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-(--border-subtle) pt-2">
                      <span className="text-[0.72rem] font-semibold text-(--text-muted)">
                        {member.employeeId ?? "No ID"} · {member.designation ?? "Employee"}
                      </span>
                      <UserStatusBadge status={member.status} />
                    </span>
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
