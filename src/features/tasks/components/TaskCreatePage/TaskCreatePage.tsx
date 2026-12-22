"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useOptionalAuth } from "@/context/AuthContext";
import { ChevronRightIcon, TodoIcon } from "@/components/icons";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";
import { taskApi } from "../../api/task.api";
import type { CreateBulkTaskInput, CreateTaskInput } from "../../types/task.types";
import { getTaskErrorView } from "../task-errors";
import { TaskForm } from "../TaskForm";

const BREADCRUMB_LINK =
  "inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * Stable idempotency key for one exact bulk creation payload. A repeated
 * network retry of the same form state reuses the key and replays the created
 * batch; changing any form field produces a new key.
 */
const buildBulkIdempotencyKey = (input: CreateBulkTaskInput): string => {
  const source = JSON.stringify(input);
  let left = 0x811c9dc5;
  let right = 0x9e3779b9;
  for (let index = 0; index < source.length; index += 1) {
    const code = source.charCodeAt(index);
    left = Math.imul(left ^ code, 0x01000193);
    right = Math.imul(right ^ (code + index), 0x85ebca6b);
  }
  return `bulk-${(left >>> 0).toString(16).padStart(8, "0")}${(right >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
};

/**
 * UI-TASK-CREATE-C1 - Create Task workspace.
 *
 * Composition follows `design/create-new-task.png`: a breadcrumb, an icon-led
 * title block, then a two-column workspace (numbered cards on the left, support
 * panels on the right) and a submit bar. All creation logic lives in `TaskForm`,
 * so this page only owns the frame and the create/cancel navigation.
 */
export const TaskCreatePage = () => {
  const router = useRouter();
  const auth = useOptionalAuth();
  const viewer = auth?.viewer ?? null;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (input: CreateTaskInput) => {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const task = await taskApi.create(input);
      router.replace(`/tasks/${task.id}`);
    } catch (createError) {
      setError(getTaskErrorView(createError).message);
    } finally {
      setPending(false);
    }
  };

  const handleCancel = () => {
    router.push("/tasks");
  };

  const handleBulkSubmit = async (input: CreateBulkTaskInput) => {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      await taskApi.createBulk({
        ...input,
        idempotencyKey: buildBulkIdempotencyKey(input),
      });
      router.replace("/tasks");
    } catch (createError) {
      setError(getTaskErrorView(createError).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      data-task-content=""
      className="flex w-full min-w-0 flex-col gap-2.5 xl:min-h-[calc(100dvh-5.625rem)]"
    >
      <nav
        data-task-breadcrumb=""
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-1 text-[12px] font-medium text-ink-muted"
      >
        <Link
          href="/dashboard"
          aria-label={TASK_CREATE_STRINGS.breadcrumbs.dashboard}
          className={BREADCRUMB_LINK}
        >
          <svg
            width={13}
            height={13}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5.5 9.5V20h13V9.5" />
          </svg>
        </Link>
        <ChevronRightIcon size={12} className="shrink-0 opacity-50" />
        <Link href="/tasks" className={BREADCRUMB_LINK}>
          {TASK_CREATE_STRINGS.breadcrumbs.tasks}
        </Link>
        <ChevronRightIcon size={12} className="shrink-0 opacity-50" />
        <span aria-current="page" className="truncate px-1 font-semibold text-ink">
          {TASK_CREATE_STRINGS.breadcrumbs.current}
        </span>
      </nav>

      <TaskForm
        viewer={viewer}
        pending={pending}
        error={error}
        onSubmit={handleSubmit}
        onBulkSubmit={handleBulkSubmit}
        onCancel={handleCancel}
        header={
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand/30 bg-brand-soft text-brand dark:bg-linear-to-br dark:from-brand/35 dark:to-[#2a1316]"
            >
              <TodoIcon size={19} />
            </span>
            <div className="min-w-0">
              <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-ink">
                {TASK_CREATE_STRINGS.title}
              </h1>
              <p className="mt-0.5 text-[12.5px] leading-snug text-ink-secondary">
                {TASK_CREATE_STRINGS.description}
              </p>
            </div>
          </div>
        }
      />
    </section>
  );
};
