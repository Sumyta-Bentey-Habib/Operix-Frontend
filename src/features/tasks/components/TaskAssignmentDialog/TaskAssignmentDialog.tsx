"use client";

import { FormEvent, ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UserIcon } from "@/components/icons";
import { taskApi } from "../../api/task.api";
import type { AssignTaskInput, Task } from "../../types/task.types";
import { TaskAssigneePicker } from "../TaskAssigneePicker";
import { TaskAssignmentRecommendations } from "../TaskAssignmentRecommendations";
import { getAssignmentAiErrorMessage } from "../assignment-ai-errors";
import { TaskAssignmentGlyph } from "./task-assignment-glyphs";
import { getAssignmentTeamId, getTaskAssignmentIdentityItems } from "./task-assignment-view";

type SelectedMember = {
  id: string;
  name: string;
  designation?: string | null;
  teamName?: string | null;
  employeeId?: string | null;
  email?: string | null;
};

export interface TaskAssignmentDialogProps {
  task: Task | null;
  pending: boolean;
  error: string | null;
  onSubmit: (input: AssignTaskInput) => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const getFocusableElements = (root: HTMLElement | null): HTMLElement[] =>
  root ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

interface TaskAssignmentDialogShellProps {
  open: boolean;
  pending: boolean;
  isReassignment?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Page-local Tailwind dialog shell for Task Assignment.
 *
 * The shared `Modal` is fixed at 560px through its CSS Module, while the
 * approved Task Assignment reference is a 620px workspace modal. This shell
 * keeps the same accessibility contract - dialog semantics, initial focus,
 * focus trap, Escape/backdrop dismissal, focus restoration and body-scroll
 * lock - using Tailwind utilities so no CSS Module is added or edited.
 */
const TaskAssignmentDialogShell = ({
  open,
  pending,
  isReassignment = false,
  onClose,
  children,
}: TaskAssignmentDialogShellProps) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const preferred = dialog.querySelector<HTMLElement>("[data-autofocus]");
    const firstFocusable = getFocusableElements(dialog)[0];
    (preferred ?? firstFocusable ?? dialog).focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      previousFocusRef.current = null;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!pending) onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;

      const active = document.activeElement;
      const inside = active instanceof Node && active !== dialog && dialog.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, pending]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        className="relative flex max-h-[min(92vh,860px)] w-full max-w-[620px] flex-col overflow-hidden rounded-[20px] border border-line bg-elevated text-ink shadow-[0_24px_80px_rgba(0,0,0,0.55)] outline-none"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="m-0 text-[24px] leading-tight font-bold tracking-[-0.02em] text-balance text-ink"
            >
              {isReassignment ? "Reassign Task" : "Assign Task"}
            </h2>
            <p
              id={descriptionId}
              className="m-0 mt-1 text-[12px] leading-snug text-pretty text-ink-secondary"
            >
              {isReassignment
                ? "Choose a new active Member. The previous assignment stays in history and eligibility is revalidated when you submit."
                : "Choose an active Member. Assignment eligibility is revalidated when you submit."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close dialog"
            className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-line bg-subtle text-ink-secondary transition-colors hover:border-line-strong hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            <TaskAssignmentGlyph kind="close" size={16} strokeWidth={2} />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  );
};

export const TaskAssignmentDialog = ({
  task,
  pending,
  error,
  onSubmit,
  onClose,
}: TaskAssignmentDialogProps) => (
  <TaskAssignmentDialogShell
    open={Boolean(task)}
    pending={pending}
    isReassignment={Boolean(task?.responsible)}
    onClose={onClose}
  >
    {task && (
      <TaskAssignmentForm
        key={task.id}
        task={task}
        pending={pending}
        error={error}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    )}
  </TaskAssignmentDialogShell>
);

interface TaskAssignmentFormProps extends Omit<TaskAssignmentDialogProps, "task"> {
  task: Task;
}

const TaskAssignmentForm = ({
  task,
  pending,
  error,
  onSubmit,
  onClose,
}: TaskAssignmentFormProps) => {
  const [selectedMember, setSelectedMember] = useState<SelectedMember | null>(null);
  const [note, setNote] = useState("");
  const [recommendations, setRecommendations] = useState<Awaited<
    ReturnType<typeof taskApi.generateAssignmentRecommendations>
  > | null>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null);
  const requestRef = useRef<{ taskId: string; controller: AbortController } | null>(null);

  // A Team bound Task only accepts that Team's active Members. The picker mirrors
  // the rule; the API still decides.
  const teamId = getAssignmentTeamId(task);
  const teamName = teamId ? (task.team?.name ?? null) : null;
  const identityItems = getTaskAssignmentIdentityItems(task);
  const selectedMeta = selectedMember
    ? [
        selectedMember.designation,
        selectedMember.teamName ?? selectedMember.employeeId ?? selectedMember.email,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  useEffect(
    () => () => {
      const request = requestRef.current;
      requestRef.current = null;
      request?.controller.abort();
    },
    [],
  );

  const generateRecommendations = async () => {
    if (recommendationsLoading) return;

    requestRef.current?.controller.abort();
    const controller = new AbortController();
    const taskId = task.id;
    requestRef.current = { taskId, controller };
    setRecommendationsLoading(true);
    setRecommendationsError(null);

    try {
      const result = await taskApi.generateAssignmentRecommendations(taskId, {
        signal: controller.signal,
      });
      if (
        !controller.signal.aborted &&
        requestRef.current?.controller === controller &&
        requestRef.current.taskId === taskId
      ) {
        setRecommendations(result);
      }
    } catch (error) {
      if (
        !controller.signal.aborted &&
        requestRef.current?.controller === controller &&
        requestRef.current.taskId === taskId
      ) {
        setRecommendationsError(getAssignmentAiErrorMessage(error));
      }
    } finally {
      if (requestRef.current?.controller === controller) {
        requestRef.current = null;
        setRecommendationsLoading(false);
      }
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMember || pending) return;
    const trimmedNote = note.trim();
    onSubmit({
      responsibleUserId: selectedMember.id,
      memberId: selectedMember.id,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-5 pt-3 pb-3 scrollbar-thin sm:px-6">
        <section
          className="flex min-w-0 shrink-0 flex-col gap-2 rounded-[12px] border border-line bg-subtle px-3.5 py-2.5"
          data-task-assignment-summary=""
          aria-label="Task summary"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-brand/30 bg-brand-soft text-brand"
            >
              <TaskAssignmentGlyph kind="layers" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[12.5px] leading-snug font-bold tracking-[0.01em] wrap-anywhere text-ink">
                {task.referenceCode}
              </p>
              <p className="m-0 mt-0.5 text-[12px] leading-snug wrap-anywhere text-ink-secondary">
                {task.title}
              </p>
            </div>
          </div>
          <dl className="m-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] leading-snug">
            {identityItems.map((item) => (
              <div key={item.label} className="inline-flex min-w-0 items-center gap-1">
                <dt className="text-ink-muted">{item.label}</dt>
                <dd className="m-0 min-w-0 font-semibold wrap-anywhere text-ink-secondary">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <TaskAssignmentRecommendations
          result={recommendations}
          loading={recommendationsLoading}
          error={recommendationsError}
          selectedMemberId={selectedMember?.id ?? ""}
          onGenerate={() => void generateRecommendations()}
          onClear={() => setSelectedMember(null)}
          onSelect={(member) =>
            setSelectedMember({
              id: member.id,
              name: member.name,
              designation: member.designation ?? null,
              teamName: member.teamName ?? null,
            })
          }
        />

        <div className="flex min-w-0 shrink-0 flex-col gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="m-0 text-[15px] leading-tight font-bold text-ink">Eligible Members</h3>
            <p className="m-0 text-[11px] leading-snug text-ink-secondary">
              Assign to an active Member from the list below.
            </p>
          </div>
          <TaskAssigneePicker
            selectedMemberId={selectedMember?.id ?? ""}
            teamId={teamId}
            teamName={teamName}
            variant="assignment"
            onSelect={(member) =>
              setSelectedMember({
                id: member.id,
                name: member.name,
                designation: member.designation,
                teamName,
                employeeId: member.employeeId,
                email: member.email,
              })
            }
            onClear={() => setSelectedMember(null)}
          />
        </div>

        <label className="flex min-w-0 shrink-0 flex-col gap-1.5 text-[12px] leading-snug font-semibold text-ink">
          <span>
            Assignment Note <span className="font-normal text-ink-muted">(Optional)</span>
          </span>
          <textarea
            className="min-h-[72px] w-full resize-y rounded-[9px] border border-line bg-field px-3 py-2.5 text-[12px] leading-relaxed font-normal text-ink placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
            value={note}
            maxLength={1000}
            rows={2}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add instructions, context, or expected outcome for the assignee..."
          />
        </label>
      </div>

      <footer className="shrink-0 px-5 pb-4 pt-1 sm:px-6">
        {error && (
          <p
            className="m-0 mb-2.5 rounded-[9px] border border-critical/35 bg-critical/10 px-3 py-2 text-[11.5px] leading-snug font-semibold text-critical"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div
            className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] border px-3 py-2 ${
              selectedMember
                ? "border-brand/35 bg-brand-soft dark:bg-linear-to-r dark:from-brand/20 dark:to-brand-soft"
                : "border-line bg-subtle"
            }`}
            data-selected-member={selectedMember?.id ?? ""}
          >
            <span
              aria-hidden="true"
              className={`grid size-7 shrink-0 place-items-center rounded-[8px] border ${
                selectedMember
                  ? "border-brand/25 bg-brand/10 text-brand"
                  : "border-line bg-field text-ink-muted"
              }`}
            >
              <UserIcon size={14} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[9.5px] leading-tight font-medium text-ink-muted">
                Selected Member
              </p>
              {selectedMember ? (
                <p className="m-0 mt-0.5 truncate text-[11.5px] leading-snug font-semibold text-ink">
                  {selectedMember.name}
                  {selectedMeta && (
                    <span className="font-normal text-ink-secondary"> · {selectedMeta}</span>
                  )}
                </p>
              ) : (
                <p className="m-0 mt-0.5 truncate text-[11.5px] leading-snug font-medium text-ink-muted">
                  No Member selected
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              className="inline-flex h-9 flex-1 items-center justify-center rounded-[9px] border border-line bg-subtle px-3.5 text-[12px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-55 sm:min-w-[72px] sm:flex-none"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </button>
            <button
              type="submit"
              aria-busy={pending}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[9px] border border-brand/70 bg-linear-to-b from-brand to-brand-hover px-3.5 text-[12px] font-semibold whitespace-nowrap text-ink-onbrand shadow-[0_4px_14px_var(--primary-emerald-glow)] transition-colors hover:from-brand-hover hover:to-brand-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-55 sm:min-w-[118px] sm:flex-none"
              disabled={!selectedMember || pending}
            >
              <TaskAssignmentGlyph kind="check" size={13} strokeWidth={2.4} />
              {task.responsible
                ? pending
                  ? "Reassigning..."
                  : "Reassign Task"
                : pending
                  ? "Assigning..."
                  : "Assign Task"}
            </button>
          </div>
        </div>
      </footer>
    </form>
  );
};
