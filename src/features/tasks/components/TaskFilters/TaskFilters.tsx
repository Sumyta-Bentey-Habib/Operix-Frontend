"use client";

import { FormEvent, useState } from "react";
import { ChevronDownIcon, ContactsIcon } from "@/components/icons";
import {
  canFilterTasksByAssignedMember,
  canFilterTasksByTeam,
  canSeeAvailableTasks,
  canSwitchTaskViews,
} from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import type { Member } from "@/features/members";
import type { Team } from "@/features/teams";
import {
  DEFAULT_TASK_FILTERS,
  filtersForTaskView,
  resolveTaskView,
  type TaskFilterState,
  type TaskOverdueFilter,
  type TaskPriorityFilter,
  type TaskScopeFilter,
  type TaskSort,
  type TaskStatusFilter,
  type TaskView,
} from "../../types/task.types";
import { TaskAssigneePicker } from "../TaskAssigneePicker";
import { TaskTeamPicker } from "../TaskTeamPicker";

const STATUS_OPTIONS: TaskStatusFilter[] = [
  "ALL",
  "PENDING",
  "ASSIGNED",
  "IN_PROGRESS",
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUIRED",
  "RESUBMITTED",
  "COMPLETED",
  "CANCELLED",
];

const PRIORITY_OPTIONS: TaskPriorityFilter[] = ["ALL", "LOW", "MEDIUM", "HIGH", "URGENT"];
const SCOPE_OPTIONS: TaskScopeFilter[] = ["ALL", "TEAM", "GLOBAL", "INDIVIDUAL"];
const OVERDUE_OPTIONS: TaskOverdueFilter[] = ["ALL", "OVERDUE", "NOT_OVERDUE"];
const SORT_OPTIONS: TaskSort[] = [
  "CREATED_AT_DESC",
  "CREATED_AT_ASC",
  "DUE_AT_ASC",
  "DUE_AT_DESC",
  "PRIORITY_DESC",
  "PRIORITY_ASC",
];

const SORT_LABELS: Record<TaskSort, string> = {
  CREATED_AT_DESC: "Newest first",
  CREATED_AT_ASC: "Oldest first",
  DUE_AT_ASC: "Due soonest",
  DUE_AT_DESC: "Due latest",
  PRIORITY_DESC: "Priority high",
  PRIORITY_ASC: "Priority low",
};

const VIEW_LABELS: Record<TaskView, string> = {
  ACCESSIBLE: "Accessible Tasks",
  MY: "My Tasks",
  AVAILABLE: "Available",
  ALL_GLOBAL: "All Global",
};

// Keep the compact layout local to the list filters. The same pickers are used
// in Task forms and the assignment dialog, where their default spacing remains.
const SCOPED_FILTER_PANEL =
  "min-w-0 rounded-[7px] border border-line-subtle bg-subtle p-2.5 " +
  "[&>.flex]:gap-2 [&_.scrollbar-thin]:max-h-32 [&_.scrollbar-thin]:gap-1.5 " +
  "[&_.scrollbar-thin>button]:min-h-11 [&_.scrollbar-thin>button]:shrink-0 [&_.scrollbar-thin>button]:gap-1.5! " +
  "[&_.scrollbar-thin>button]:py-1.5! " +
  "[&>.flex>div:has(>div+h2+p)]:p-2.5! " +
  "[&>.flex>div:has(>div+h2+p)>div:first-child]:hidden!";

const taskViewsFor = (viewer: OperixViewer): TaskView[] => {
  if (viewer.role === "ADMIN") return ["ACCESSIBLE", "MY", "AVAILABLE", "ALL_GLOBAL"];

  return canSeeAvailableTasks(viewer) ? ["MY", "AVAILABLE", "ALL_GLOBAL"] : ["MY", "ALL_GLOBAL"];
};

export interface TaskFiltersProps {
  viewer: OperixViewer;
  filters: TaskFilterState;
  onApply: (filters: TaskFilterState) => void;
  onClear: () => void;
}

const FilterHeaderIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6" />
  </svg>
);

const SearchIcon = () => (
  <svg
    className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const ApplyIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const RefreshIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    <path d="M3 21v-5h5" />
  </svg>
);

export const TaskFilters = ({ viewer, filters, onApply, onClear }: TaskFiltersProps) => {
  const [draft, setDraft] = useState(filters);
  const [openPanel, setOpenPanel] = useState<"team" | "more" | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const activeView = resolveTaskView(viewer, draft);
  const showViewSwitcher = canSwitchTaskViews(viewer);
  const availableView = activeView === "AVAILABLE";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOpenPanel(null);
    onApply({
      ...draft,
      q: draft.q.trim(),
      ...(draft.scope === "GLOBAL" ? { teamId: "" } : {}),
    });
  };

  const switchView = (nextView: TaskView) => {
    if (nextView === activeView) return;
    setOpenPanel(null);
    setSelectedTeam(null);
    setSelectedMember(null);
    const nextFilters = filtersForTaskView(draft, nextView);
    setDraft(nextFilters);
    onApply({ ...nextFilters, q: nextFilters.q.trim() });
  };

  const showTeamFilter = canFilterTasksByTeam(viewer) && draft.scope !== "GLOBAL";
  const showMemberFilter = canFilterTasksByAssignedMember(viewer) && !availableView;

  // Active filter counter
  const activeCount = [
    draft.q.trim() ? "q" : null,
    draft.scope !== "ALL" ? "scope" : null,
    draft.status !== "ALL" && !availableView ? "status" : null,
    draft.priority !== "ALL" ? "priority" : null,
    draft.overdue !== "ALL" ? "overdue" : null,
    draft.teamId ? "team" : null,
    draft.responsibleUserId ? "member" : null,
  ].filter(Boolean).length;

  return (
    <form
      className="@container grid min-w-0 gap-2 rounded-[10px] border border-line bg-linear-to-br from-subtle to-elevated p-2 dark:border-[#262628] dark:from-[#1a1a1c] dark:to-[#131315]"
      onSubmit={submit}
    >
      {/* Global Board view switcher */}
      {showViewSwitcher && (
        <div
          className="flex flex-wrap gap-1 border-b border-line-subtle pb-2"
          role="tablist"
          aria-label="Task views"
        >
          {taskViewsFor(viewer).map((view) => (
            <button
              key={view}
              type="button"
              role="tab"
              aria-selected={activeView === view}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[7px] px-3 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${activeView === view ? "bg-brand-soft text-ink" : "text-ink-secondary hover:bg-hover"}`}
              onClick={() => switchView(view)}
            >
              {VIEW_LABELS[view]}
            </button>
          ))}
        </div>
      )}

      {/* Main Filter Controls Grid */}
      <div className="grid min-w-0 grid-cols-2 items-start gap-2 @2xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] @4xl:grid-cols-[minmax(9rem,2.65fr)_minmax(6rem,1fr)_minmax(5rem,1fr)_minmax(6rem,1.12fr)_minmax(5rem,.65fr)_auto] @4xl:[&_button]:min-h-[38px] @4xl:[&_input]:min-h-[38px] @4xl:[&_select]:min-h-[38px]">
        {/* Search */}
        <label className="col-span-full grid min-w-0 gap-1 @2xl:col-span-1">
          <span className="text-xs font-semibold text-ink-secondary @4xl:sr-only">Search</span>
          <div className="relative min-w-0">
            <SearchIcon />
            <input
              className="min-h-10 w-full min-w-0 rounded-[7px] border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70 ps-9"
              value={draft.q}
              onChange={(event) => setDraft((current) => ({ ...current, q: event.target.value }))}
              placeholder="Reference, title, description"
            />
          </div>
        </label>

        {/* Status (pinned to Pending in the Available view) */}
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-semibold text-ink-secondary @4xl:sr-only">Status</span>
          <select
            className="min-h-10 w-full min-w-0 rounded-[7px] border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
            value={availableView ? "PENDING" : draft.status}
            disabled={availableView}
            aria-describedby={availableView ? "available-view-status-hint" : undefined}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                status: event.target.value as TaskStatusFilter,
              }))
            }
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status === "ALL" ? "All statuses" : status.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          {availableView && (
            <span
              id="available-view-status-hint"
              className="text-pretty text-xs text-ink-secondary"
            >
              Available tasks are always Pending.
            </span>
          )}
        </label>

        {showTeamFilter && (
          <button
            type="button"
            onClick={() => setOpenPanel(openPanel === "team" ? null : "team")}
            aria-expanded={openPanel === "team"}
            aria-controls="task-team-options"
            className="flex min-h-10 min-w-0 items-center gap-1.5 self-end rounded-[7px] border border-line bg-field px-2 text-start text-sm font-medium text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span aria-hidden="true" className="hidden shrink-0 @5xl:block">
              <ContactsIcon size={15} />
            </span>
            <span className="min-w-0 flex-1 truncate">
              Team: {selectedTeam?.name ?? (draft.teamId ? "Selected" : "All")}
            </span>
            <span aria-hidden="true" className="shrink-0">
              <ChevronDownIcon size={13} />
            </span>
          </button>
        )}
        {/* Sort */}
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-semibold text-ink-secondary @4xl:sr-only">Sort</span>
          <select
            className="min-h-10 w-full min-w-0 rounded-[7px] border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
            value={draft.sort}
            onChange={(event) =>
              setDraft((current) => ({ ...current, sort: event.target.value as TaskSort }))
            }
          >
            {SORT_OPTIONS.map((sort) => (
              <option key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => setOpenPanel(openPanel === "more" ? null : "more")}
          aria-expanded={openPanel === "more"}
          aria-controls="task-more-options"
          className="flex min-h-10 items-center justify-center gap-2 self-end rounded-[7px] border border-line bg-field px-2 text-sm font-medium whitespace-nowrap text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand"
        >
          <FilterHeaderIcon /> Filters
          {activeCount > 0 && <span className="tabular-nums">({activeCount})</span>}
        </button>
        {/* Action Buttons */}
        <div className="col-span-full flex flex-wrap items-center justify-end gap-2 @4xl:col-span-1 @4xl:self-end">
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[7px] border border-brand/70 bg-brand-soft px-2.5 text-xs font-semibold whitespace-nowrap text-ink hover:bg-brand-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ApplyIcon />
            Apply Filters
          </button>
          <button
            type="button"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[7px] px-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand border border-line bg-elevated text-ink hover:bg-hover"
            onClick={() => {
              setOpenPanel(null);
              setSelectedTeam(null);
              setSelectedMember(null);
              // Keep the active view so the switcher and the pinned status stay in step.
              setDraft({ ...DEFAULT_TASK_FILTERS, view: activeView });
              onClear();
            }}
          >
            <RefreshIcon />
            Clear
          </button>
        </div>
      </div>

      <div id="task-team-options" hidden={openPanel !== "team"}>
        {showTeamFilter ? (
          <div className={SCOPED_FILTER_PANEL}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-line-strong" />
                <span className="text-xs font-semibold text-ink-secondary">Team filter</span>
              </div>
              {draft.teamId && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-ink">
                  Active
                </span>
              )}
            </div>
            <TaskTeamPicker
              selectedTeamId={draft.teamId}
              selectedTeam={selectedTeam}
              onSelect={(team) => {
                setSelectedTeam(team);
                setDraft((current) => ({ ...current, teamId: team.id }));
              }}
              onClear={() => {
                setSelectedTeam(null);
                setDraft((current) => ({ ...current, teamId: "" }));
              }}
            />
          </div>
        ) : null}
      </div>
      <div id="task-more-options" hidden={openPanel !== "more"}>
        <div className="grid gap-2 border-t border-line-subtle pt-2 @xs:grid-cols-2 @lg:grid-cols-3">
          {/* Scope (SUPER_ADMIN only) */}
          {viewer.role === "SUPER_ADMIN" && (
            <label className="grid min-w-0 gap-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Scope</span>
              <select
                className="min-h-11 w-full min-w-0 rounded-[7px] border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
                value={draft.scope ?? "ALL"}
                onChange={(event) => {
                  const nextScope = event.target.value as TaskScopeFilter;
                  setDraft((current) => ({
                    ...current,
                    scope: nextScope,
                    ...(nextScope === "GLOBAL" ? { teamId: "" } : {}),
                  }));
                  if (nextScope === "GLOBAL") {
                    setSelectedTeam(null);
                  }
                }}
              >
                {SCOPE_OPTIONS.map((scopeOption) => (
                  <option key={scopeOption} value={scopeOption}>
                    {scopeOption === "ALL"
                      ? "All scopes"
                      : scopeOption === "GLOBAL"
                        ? "Global tasks"
                        : scopeOption === "INDIVIDUAL"
                          ? "Individual tasks"
                          : "Team tasks"}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Priority */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Priority</span>
            <select
              className="min-h-11 w-full min-w-0 rounded-[7px] border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
              value={draft.priority}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  priority: event.target.value as TaskPriorityFilter,
                }))
              }
            >
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  {priority === "ALL" ? "All priorities" : priority}
                </option>
              ))}
            </select>
          </label>

          {/* Overdue */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-xs font-semibold text-ink-secondary">Overdue</span>
            <select
              className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
              value={draft.overdue}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  overdue: event.target.value as TaskOverdueFilter,
                }))
              }
            >
              {OVERDUE_OPTIONS.map((overdue) => (
                <option key={overdue} value={overdue}>
                  {overdue === "ALL" ? "All" : overdue === "OVERDUE" ? "Overdue" : "Not Overdue"}
                </option>
              ))}
            </select>
          </label>
        </div>
        {showMemberFilter ? (
          <div className={SCOPED_FILTER_PANEL}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-line-strong" />
                <span className="text-xs font-semibold text-ink-secondary">
                  Assigned Member filter
                </span>
              </div>
              {draft.responsibleUserId && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-ink">
                  Active
                </span>
              )}
            </div>
            <TaskAssigneePicker
              selectedMemberId={draft.responsibleUserId}
              selectedMember={selectedMember}
              requireActive={false}
              onSelect={(member) => {
                setSelectedMember(member);
                setDraft((current) => ({ ...current, responsibleUserId: member.id }));
              }}
              onClear={() => {
                setSelectedMember(null);
                setDraft((current) => ({ ...current, responsibleUserId: "" }));
              }}
            />
          </div>
        ) : null}
      </div>
    </form>
  );
};
