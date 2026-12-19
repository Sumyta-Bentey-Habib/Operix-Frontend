"use client";

import React from "react";
import Link from "next/link";
import { SparklesIcon } from "@/components/icons";
import { TaskPriorityBadge } from "@/features/tasks/components/TaskPriorityBadge";
import { TaskStatusBadge } from "@/features/tasks/components/TaskStatusBadge";
import type { AskOperixResponse } from "@/features/assistant";
import { OPEN_OPS_STRINGS } from "../../constants/open-ops-constants";
import type { AssistantMessage } from "../../types/open-ops.types";
import { formatOpenOpsDateTime, formatOpenOpsDate } from "../../utils/open-ops-format";

export interface MessageItemProps {
  message: AssistantMessage;
}

const answerHeading = (response: AskOperixResponse): string => {
  if (response.status === "NEEDS_CLARIFICATION") return OPEN_OPS_STRINGS.clarificationLabel;
  if (response.status === "UNSUPPORTED") return OPEN_OPS_STRINGS.unsupportedLabel;
  return OPEN_OPS_STRINGS.answerLabel;
};

const AssistantAnswerBody: React.FC<{ response: AskOperixResponse; content: string }> = ({
  response,
  content,
}) => {
  const mainText = response.clarification ?? response.answer ?? content;
  return (
    <div className="min-w-0 space-y-3">
      <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">
        {mainText}
      </p>

      {response.highlights.length > 0 && (
        <section className="min-w-0">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            {OPEN_OPS_STRINGS.highlightsLabel}
          </h3>
          <ul className="mt-1.5 space-y-1">
            {response.highlights.map((highlight) => (
              <li
                key={highlight}
                className="flex min-w-0 gap-2 text-[12.5px] leading-relaxed text-ink-secondary"
              >
                <span
                  aria-hidden="true"
                  className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand"
                />
                <span className="min-w-0 break-words">{highlight}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {response.references.tasks.length > 0 && (
        <section className="min-w-0">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            {OPEN_OPS_STRINGS.matchingTasksLabel}
          </h3>
          <ul className="mt-1.5 grid grid-cols-1 gap-2">
            {response.references.tasks.map((task) => (
              <li
                key={task.id}
                className="min-w-0 rounded-[10px] border border-line bg-elevated p-2.5"
              >
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold tracking-[0.05em] text-ink-muted">
                      {task.referenceCode}
                    </p>
                    <p className="break-words text-[12.5px] font-semibold text-ink">{task.title}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    <TaskStatusBadge status={task.status} />
                    <TaskPriorityBadge priority={task.priority} />
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-ink-muted">
                    {task.dueAt ? `Due ${formatOpenOpsDate(task.dueAt)}` : "No due date"}
                  </p>
                  <Link
                    href={`/tasks/${task.id}`}
                    className="rounded-[7px] px-1.5 py-0.5 text-[11.5px] font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    {OPEN_OPS_STRINGS.viewTask}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {response.references.operations && (
        <section className="min-w-0 rounded-[10px] border border-line bg-elevated px-2.5 py-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            {OPEN_OPS_STRINGS.snapshotLabel}
          </h3>
          <p className="mt-0.5 text-[12px] text-ink-secondary">
            {response.references.operations.days} day view · As of{" "}
            {formatOpenOpsDateTime(response.references.operations.asOf)}
          </p>
        </section>
      )}

      {response.limitations.length > 0 && (
        <section className="min-w-0 rounded-[10px] border border-line bg-subtle px-2.5 py-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            {OPEN_OPS_STRINGS.limitationsLabel}
          </h3>
          <ul className="mt-1 list-disc space-y-0.5 ps-4">
            {response.limitations.map((limitation) => (
              <li
                key={limitation}
                className="break-words text-[11.5px] leading-relaxed text-ink-secondary"
              >
                {limitation}
              </li>
            ))}
          </ul>
        </section>
      )}

      {response.confidence && (
        <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          {OPEN_OPS_STRINGS.confidenceLabel}: {response.confidence}
        </p>
      )}
    </div>
  );
};

export const MessageItem: React.FC<MessageItemProps> = ({ message }) => {
  const isUser = message.role === "USER";
  const timestamp = formatOpenOpsDateTime(message.createdAt);

  if (isUser) {
    return (
      <article
        className="flex min-w-0 justify-end px-3 sm:px-4"
        data-message-id={message.id}
        data-message-role="USER"
      >
        <div className="flex min-w-0 max-w-[88%] flex-col items-end gap-1">
          <div className="min-w-0 rounded-[14px] rounded-br-[4px] border border-line bg-hover px-3.5 py-2.5">
            <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">
              {message.content}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10.5px] text-ink-muted">
            <span>You</span>
            <span aria-hidden="true">·</span>
            <time dateTime={message.createdAt} title={timestamp}>
              {timestamp}
            </time>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className="flex min-w-0 items-start gap-2.5 px-3 sm:px-4"
      data-message-id={message.id}
      data-message-role="ASSISTANT"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-[9px] bg-brand-soft text-brand"
      >
        <SparklesIcon size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[12.5px] font-semibold text-ink">
            {OPEN_OPS_STRINGS.assistantName}
          </span>
          <span className="rounded-full border border-line bg-subtle px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            {OPEN_OPS_STRINGS.assistantBadge}
          </span>
          <time
            dateTime={message.createdAt}
            title={timestamp}
            className="text-[10.5px] text-ink-muted"
          >
            {timestamp}
          </time>
        </header>
        <div className="mt-1.5 min-w-0 rounded-[14px] rounded-tl-[4px] border border-line bg-subtle/70 px-3.5 py-3">
          {message.response ? (
            <>
              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                {answerHeading(message.response)}
              </p>
              <AssistantAnswerBody response={message.response} content={message.content} />
            </>
          ) : (
            <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">
              {message.content}
            </p>
          )}
        </div>
      </div>
    </article>
  );
};
