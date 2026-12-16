"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircleIcon,
  ClockIcon,
  FilterEditIcon,
  PlusIcon,
  SearchIcon,
  TodoIcon,
} from "@/components/icons";
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_FILTER_TABS,
  TODO_STRINGS,
} from "../../constants/todo-strings";
import { useAdminTodos } from "../../hooks/use-admin-todos";
import type {
  CreateTodoInput,
  TodoCategory,
  TodoItem,
  TodoPriority,
  TodoSortField,
  TodoStatusFilter,
  UpdateTodoInput,
} from "../../types/todo.types";
import { TodoModal } from "../TodoModal/TodoModal";
import {
  CARD_CLASS,
  CLEAR_COMPLETED_BUTTON_CLASS,
  FIELD_CONTROL_CLASS,
  FOCUS_RING,
  GHOST_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
  TodoEmptyState,
  TodoErrorState,
  TodoInlineAlert,
  TodoItemRow,
  TodoListSkeleton,
  TodoPageHeader,
  TodoPagination,
  TodoProgressPanel,
  TodoQuickAddPanel,
  TodoScopePanel,
  TodoSelectField,
  TodoSummaryCard,
  AlertTriangleIcon,
  formatTodoCount,
} from "./TodoWorkspaceParts";

const DEFAULT_SORT_BY: TodoSortField = "createdAt";

export const TodoList: React.FC = () => {
  const {
    filteredTodos,
    stats,
    meta,
    filterState,
    setFilterState,
    resetFilters,
    setPage,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    clearCompleted,
    isAdmin,
    isLoading,
    isSubmitting,
    error,
    reloadTodos,
    hasLoaded,
  } = useAdminTodos();

  const searchParams = useSearchParams();
  const [quickTitle, setQuickTitle] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);

  useEffect(() => {
    if (searchParams?.get("action") === "create") {
      const timer = window.setTimeout(() => {
        setEditingTodo(null);
        setIsModalOpen(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams]);

  if (!isAdmin) {
    return (
      <div role="alert" className={`${CARD_CLASS} flex flex-col gap-1.5 px-4 py-4`}>
        <h2 className="m-0 text-[13px] font-semibold text-ink">
          {TODO_STRINGS.errors.unauthorized}
        </h2>
      </div>
    );
  }

  const handleQuickAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!quickTitle.trim() || isSubmitting) return;

    try {
      await addTodo({
        title: quickTitle.trim(),
        priority: "MEDIUM",
        category: "OPERATIONS",
      });
      setQuickTitle("");
    } catch {
      // Error is set and handled in useAdminTodos
    }
  };

  const handleOpenCreateModal = () => {
    setEditingTodo(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (todo: TodoItem) => {
    setEditingTodo(todo);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (data: CreateTodoInput | UpdateTodoInput) => {
    try {
      if (editingTodo) {
        await updateTodo(editingTodo.id, data as UpdateTodoInput);
      } else {
        await addTodo(data as CreateTodoInput);
      }
    } catch {
      // Handled in hook
    }
  };

  const handleToggle = (id: string) => {
    void toggleTodo(id).catch(() => undefined);
  };

  const handleDelete = (id: string) => {
    void deleteTodo(id).catch(() => undefined);
  };

  const summaryLoading = isLoading && !hasLoaded;
  const loadError = Boolean(error) && !isLoading && !hasLoaded;
  const summaryUnavailable = loadError;
  const showInlineError = Boolean(error) && !loadError;
  const hasActiveFilters =
    filterState.status !== "ALL" ||
    filterState.priority !== "ALL" ||
    filterState.category !== "ALL" ||
    filterState.search.trim().length > 0 ||
    filterState.sortBy !== DEFAULT_SORT_BY;
  const filteredEmpty = hasActiveFilters;
  const summaryValue = (value: number) => (summaryUnavailable ? "—" : formatTodoCount(value));
  const summaryHint = (hint: string) => (summaryUnavailable ? "Unavailable" : hint);

  const emptyState = filteredEmpty ? (
    <TodoEmptyState
      title={TODO_STRINGS.empty.noSearchResultsTitle}
      message={TODO_STRINGS.empty.noSearchResultsSubtitle}
      filtered
      onResetFilters={resetFilters}
    />
  ) : (
    <TodoEmptyState
      title={TODO_STRINGS.empty.noTasksTitle}
      message={TODO_STRINGS.empty.noTasksSubtitle}
      filtered={false}
      onResetFilters={resetFilters}
    />
  );

  return (
    <section
      aria-busy={isLoading || undefined}
      className="@container/todos flex min-w-0 grow flex-col gap-3"
    >
      <TodoPageHeader
        description={TODO_STRINGS.pageSubtitle}
        actions={
          <button
            type="button"
            className={PRIMARY_BUTTON_CLASS}
            onClick={handleOpenCreateModal}
            disabled={isSubmitting}
          >
            <PlusIcon size={15} />
            <span>{TODO_STRINGS.openNewTaskModal}</span>
          </button>
        }
      />

      {showInlineError ? (
        <TodoInlineAlert
          message={error ?? TODO_STRINGS.errors.genericFailed}
          onRetry={() => void reloadTodos()}
        />
      ) : null}

      <section
        aria-label="Todo summary"
        className="grid min-w-0 shrink-0 gap-2.5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <TodoSummaryCard
          dataKey="total"
          label={TODO_STRINGS.stats.total}
          value={summaryValue(stats.total)}
          hint={summaryHint(
            `${stats.completionRate}% ${TODO_STRINGS.stats.completionRate.toLowerCase()}`,
          )}
          icon={<TodoIcon size={18} />}
          tone="brand"
          emphasise
          loading={summaryLoading}
        />
        <TodoSummaryCard
          dataKey="active"
          label={TODO_STRINGS.stats.active}
          value={summaryValue(stats.active)}
          hint={summaryHint(TODO_STRINGS.stats.activeSubtext)}
          icon={<ClockIcon size={18} />}
          tone="caution"
          loading={summaryLoading}
        />
        <TodoSummaryCard
          dataKey="completed"
          label={TODO_STRINGS.stats.completed}
          value={summaryValue(stats.completed)}
          hint={summaryHint(TODO_STRINGS.stats.completedSubtext)}
          icon={<CheckCircleIcon size={18} />}
          tone="positive"
          loading={summaryLoading}
        />
        <TodoSummaryCard
          dataKey="urgent"
          label={TODO_STRINGS.stats.urgent}
          value={summaryValue(stats.urgent)}
          hint={summaryHint(
            stats.overdue > 0
              ? `${stats.overdue} ${TODO_STRINGS.stats.overdueItemsSuffix}`
              : TODO_STRINGS.stats.urgentSubtextDefault,
          )}
          icon={<AlertTriangleIcon size={18} />}
          tone="critical"
          loading={summaryLoading}
        />
      </section>

      <div className="flex min-w-0 flex-col @min-[1180px]/todos:min-h-0 @min-[1180px]/todos:flex-1">
        <div className="grid min-w-0 gap-3 @min-[1180px]/todos:min-h-0 @min-[1180px]/todos:flex-1 @min-[1180px]/todos:grid-cols-[minmax(0,1fr)_300px] @min-[1180px]/todos:grid-rows-[minmax(0,1fr)] @min-[1180px]/todos:items-stretch">
          <div className="flex min-w-0 flex-col gap-3 @min-[1180px]/todos:min-h-0">
            <div
              role="group"
              aria-label="Todo filters"
              className="flex min-w-0 shrink-0 flex-wrap items-center gap-1.5"
            >
              <div
                role="tablist"
                aria-label={TODO_STRINGS.filters.statusLabel}
                className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-[10px] border border-line bg-subtle p-1"
              >
                {STATUS_FILTER_TABS.map((tab) => {
                  const active = filterState.status === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`inline-flex h-7 items-center justify-center rounded-[7px] px-2.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none ${FOCUS_RING} ${
                        active
                          ? "bg-brand text-ink-inverse shadow-sm"
                          : "text-ink-secondary hover:bg-hover hover:text-ink"
                      }`}
                      onClick={() =>
                        setFilterState((prev) => ({
                          ...prev,
                          status: tab.value as TodoStatusFilter,
                        }))
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <label className="min-w-[120px] flex-1 basis-[140px]">
                <span className="sr-only">{TODO_STRINGS.filters.searchLabel}</span>
                <span className="relative block">
                  <SearchIcon
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    type="search"
                    aria-label={TODO_STRINGS.filters.searchLabel}
                    className={`${FIELD_CONTROL_CLASS} pl-8`}
                    placeholder={TODO_STRINGS.searchPlaceholder}
                    value={filterState.search}
                    onChange={(event) =>
                      setFilterState((prev) => ({ ...prev, search: event.target.value }))
                    }
                  />
                </span>
              </label>

              <TodoSelectField
                label={TODO_STRINGS.filters.priorityLabel}
                value={filterState.priority}
                onChange={(value) =>
                  setFilterState((prev) => ({
                    ...prev,
                    priority: value as "ALL" | TodoPriority,
                  }))
                }
                icon={<FilterEditIcon size={13} />}
                className="w-[136px] shrink-0"
              >
                <option value="ALL">{TODO_STRINGS.filters.allPriorities}</option>
                {PRIORITY_OPTIONS.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </TodoSelectField>

              <TodoSelectField
                label={TODO_STRINGS.filters.categoryLabel}
                value={filterState.category}
                onChange={(value) =>
                  setFilterState((prev) => ({
                    ...prev,
                    category: value as "ALL" | TodoCategory,
                  }))
                }
                className="w-[146px] shrink-0"
              >
                <option value="ALL">{TODO_STRINGS.filters.allCategories}</option>
                {CATEGORY_OPTIONS.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </TodoSelectField>

              <TodoSelectField
                label={TODO_STRINGS.filters.sortLabel}
                value={filterState.sortBy}
                onChange={(value) =>
                  setFilterState((prev) => ({
                    ...prev,
                    sortBy: value as TodoSortField,
                  }))
                }
                className="w-[136px] shrink-0"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </TodoSelectField>

              <div className="ml-auto flex shrink-0 items-center gap-1.5">
                {hasActiveFilters ? (
                  <button type="button" className={GHOST_BUTTON_CLASS} onClick={resetFilters}>
                    {TODO_STRINGS.filters.reset}
                  </button>
                ) : null}
                {stats.completed > 0 ? (
                  <button
                    type="button"
                    className={CLEAR_COMPLETED_BUTTON_CLASS}
                    onClick={() => {
                      void clearCompleted().catch(() => undefined);
                    }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? TODO_STRINGS.clearing : TODO_STRINGS.actions.clearCompleted}
                  </button>
                ) : null}
              </div>
            </div>

            <section
              aria-labelledby="todo-list-heading"
              data-todo-list-shell=""
              className={`${CARD_CLASS} flex min-h-[360px] min-w-0 flex-col overflow-hidden @min-[1180px]/todos:h-auto @min-[1180px]/todos:min-h-0 @min-[1180px]/todos:flex-1 @min-[1180px]/todos:[contain:size]`}
            >
              <h2 id="todo-list-heading" className="sr-only">
                Todo checklist
              </h2>
              {isLoading ? (
                <span role="status" aria-label="Loading todos" className="sr-only">
                  {TODO_STRINGS.loading}
                </span>
              ) : null}

              <header className="flex min-w-0 shrink-0 items-center justify-between gap-2 border-b border-line-subtle px-3.5 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <TodoIcon size={14} className="shrink-0 text-brand" />
                  <h3 className="m-0 truncate text-[12px] leading-tight font-bold text-ink">
                    {TODO_STRINGS.list.title}
                  </h3>
                  {!summaryLoading && !loadError ? (
                    <span
                      data-todo-total-count=""
                      className="shrink-0 rounded-full border border-line bg-subtle px-2 py-0.5 text-[10px] leading-4 font-semibold text-ink-secondary tabular-nums"
                    >
                      {formatTodoCount(meta.total)}
                    </span>
                  ) : null}
                </div>
                {hasActiveFilters ? (
                  <span className="shrink-0 rounded-full border border-brand/25 bg-brand-soft px-2 py-0.5 text-[9.5px] leading-4 font-semibold text-brand">
                    {TODO_STRINGS.list.filteredView}
                  </span>
                ) : (
                  <span className="shrink-0 text-[10px] leading-4 text-ink-muted">
                    {TODO_STRINGS.list.allTasks}
                  </span>
                )}
              </header>

              <div
                role="region"
                aria-label="Todo list"
                tabIndex={0}
                className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
              >
                {summaryLoading ? (
                  <TodoListSkeleton />
                ) : loadError ? (
                  <TodoErrorState
                    title={TODO_STRINGS.empty.fetchErrorTitle}
                    message={error ?? TODO_STRINGS.empty.fetchErrorSubtitle}
                    onRetry={() => void reloadTodos()}
                  />
                ) : filteredTodos.length === 0 ? (
                  emptyState
                ) : (
                  <div className="min-w-0">
                    {filteredTodos.map((todo) => (
                      <TodoItemRow
                        key={todo.id}
                        todo={todo}
                        disabled={isSubmitting}
                        onToggle={handleToggle}
                        onEdit={handleOpenEditModal}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                )}
              </div>

              {!summaryLoading && !loadError && meta.total > 0 ? (
                <div className="shrink-0 border-t border-line-subtle">
                  <TodoPagination meta={meta} onPageChange={setPage} disabled={isLoading} />
                </div>
              ) : null}
            </section>
          </div>

          <aside
            aria-label="Todo insights and actions"
            className="grid min-w-0 gap-2.5 sm:grid-cols-2 @min-[1180px]/todos:flex @min-[1180px]/todos:h-full @min-[1180px]/todos:min-h-0 @min-[1180px]/todos:flex-col"
          >
            <TodoQuickAddPanel
              title={quickTitle}
              onChange={setQuickTitle}
              onSubmit={handleQuickAdd}
              saving={isSubmitting}
            />
            <TodoScopePanel />
            <TodoProgressPanel
              stats={stats}
              loading={summaryLoading}
              unavailable={summaryUnavailable}
            />
          </aside>
        </div>
      </div>

      <TodoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        initialData={editingTodo}
        isSubmitting={isSubmitting}
      />
    </section>
  );
};
