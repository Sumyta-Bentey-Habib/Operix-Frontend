"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { SparklesIcon } from "@/components/icons";
import { OPEN_OPS_STRINGS } from "../../constants/open-ops-constants";
import type { PendingAssistantTurn } from "../../types/open-ops.types";
import type { AssistantMessage } from "../../types/open-ops.types";
import { OPEN_OPS_FOCUS_RING } from "../ConversationSidebar/ConversationRowActions";
import { MessageItem } from "../MessageItem/MessageItem";

export interface MessageListProps {
  messages: AssistantMessage[];
  profileName: string | null;
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER" | null;
  hasConversation: boolean;
  loading: boolean;
  loadingOlder: boolean;
  hasOlder: boolean;
  error: string | null;
  olderError: string | null;
  onLoadOlder: () => void;
  onRetry: () => void;
  sending: boolean;
  pendingTurn: PendingAssistantTurn | null;
  onUseExample: (example: string) => void;
  canStartChat: boolean;
}

const MEMBER_EXAMPLES = [
  "What overdue Tasks do I have?",
  "Show my urgent Tasks.",
  "How many assigned Tasks are in progress?",
];

const ADMIN_EXAMPLES = [
  "How many Tasks are overdue?",
  "Show high priority overdue Tasks.",
  "Give me a 7 day operational summary.",
];

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  profileName,
  role,
  hasConversation,
  loading,
  loadingOlder,
  hasOlder,
  error,
  olderError,
  onLoadOlder,
  onRetry,
  sending,
  pendingTurn,
  onUseExample,
  canStartChat,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const previousFirstIdRef = useRef<string | null>(null);
  const preserveScrollRef = useRef<{ previousTop: number; previousHeight: number } | null>(null);

  const examples = useMemo(() => (role === "MEMBER" ? MEMBER_EXAMPLES : ADMIN_EXAMPLES), [role]);
  const capabilities = useMemo(() => {
    if (role === "MEMBER") return [OPEN_OPS_STRINGS.memberCapabilities];
    return [OPEN_OPS_STRINGS.adminCapabilities];
  }, [role]);

  const firstId = messages[0]?.id ?? null;
  const lastId = messages[messages.length - 1]?.id ?? null;

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const firstChanged = previousFirstIdRef.current !== firstId;
    const isPrepend =
      firstChanged && previousFirstIdRef.current !== null && preserveScrollRef.current !== null;

    if (isPrepend && preserveScrollRef.current) {
      const { previousTop, previousHeight } = preserveScrollRef.current;
      container.scrollTop = container.scrollHeight - previousHeight + previousTop;
      preserveScrollRef.current = null;
    } else if (firstChanged && previousFirstIdRef.current === null && lastId) {
      container.scrollTop = container.scrollHeight;
    } else if (lastId) {
      container.scrollTop = container.scrollHeight;
    }

    previousFirstIdRef.current = firstId;
  }, [firstId, lastId, messages.length, sending, pendingTurn]);

  const handleLoadOlder = (): void => {
    const container = scrollRef.current;
    if (container) {
      preserveScrollRef.current = {
        previousTop: container.scrollTop,
        previousHeight: container.scrollHeight,
      };
    }
    onLoadOlder();
  };

  const handleUseExample = (example: string): void => {
    if (!canStartChat) return;
    onUseExample(example);
  };

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3 [scrollbar-width:thin]"
      data-open-ops-messages=""
    >
      {loading && (
        <div role="status" aria-label="Loading conversation messages" className="px-4 py-3">
          <div className="flex flex-col gap-3">
            <div className="ms-auto h-9 w-2/5 animate-pulse rounded-[12px] bg-subtle motion-reduce:animate-none" />
            <div className="flex gap-2.5">
              <span className="size-7 shrink-0 animate-pulse rounded-[9px] bg-subtle motion-reduce:animate-none" />
              <span className="h-20 flex-1 animate-pulse rounded-[12px] bg-subtle motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="mx-auto my-6 max-w-md rounded-[12px] border border-line bg-subtle p-4 text-center"
        >
          <p className="text-[12.5px] leading-relaxed text-ink-secondary">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className={[
              "mt-3 rounded-[9px] border border-line bg-elevated px-3 py-1.5 text-[12px] font-semibold text-ink hover:bg-hover",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {OPEN_OPS_STRINGS.retry}
          </button>
        </div>
      )}

      {!loading && !error && hasConversation && hasOlder && (
        <div className="mb-2 flex justify-center px-4">
          <button
            type="button"
            onClick={handleLoadOlder}
            disabled={loadingOlder}
            className={[
              "rounded-[8px] border border-line bg-elevated px-2.5 py-1 text-[11px] font-semibold text-ink-secondary",
              "hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-60",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {loadingOlder
              ? OPEN_OPS_STRINGS.loadingEarlierMessages
              : OPEN_OPS_STRINGS.loadEarlierMessages}
          </button>
        </div>
      )}

      {!loading && !error && olderError && (
        <div
          role="alert"
          className="mx-auto mb-2 flex max-w-md items-center justify-between gap-2 rounded-[9px] border border-line bg-subtle px-2.5 py-1.5"
        >
          <span className="text-[11px] text-ink-secondary">{olderError}</span>
          <button
            type="button"
            onClick={handleLoadOlder}
            className={[
              "text-[11px] font-semibold text-brand hover:underline",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {OPEN_OPS_STRINGS.retry}
          </button>
        </div>
      )}

      {!loading && !error && messages.length === 0 && !sending && (
        <div
          className="mx-auto flex w-full max-w-2xl flex-col px-4 py-4 sm:py-7"
          data-open-ops-empty-chat=""
        >
          <span
            aria-hidden="true"
            className="mb-3 grid size-10 place-items-center rounded-[12px] bg-brand-soft text-brand"
          >
            <SparklesIcon size={19} />
          </span>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
            {OPEN_OPS_STRINGS.pageTitle}
          </p>
          <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-ink sm:text-[25px]">
            {profileName ? `Hello, ${profileName}` : OPEN_OPS_STRINGS.emptyTitle}
          </h2>
          <p className="mt-1.5 max-w-[58ch] text-[13px] leading-relaxed text-ink-secondary">
            {OPEN_OPS_STRINGS.emptySubtitle}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {capabilities.map((capability) => (
              <span
                key={capability}
                className="rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary"
              >
                {capability}
              </span>
            ))}
          </div>

          <section className="mt-5" aria-label={OPEN_OPS_STRINGS.examplesLabel}>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              {OPEN_OPS_STRINGS.examplesLabel}
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleUseExample(example)}
                  disabled={!canStartChat}
                  className={[
                    "min-w-0 rounded-[11px] border border-line bg-elevated px-3 py-2.5 text-start",
                    "text-[12px] font-medium leading-snug text-ink hover:border-line-strong hover:bg-hover",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    OPEN_OPS_FOCUS_RING,
                  ].join(" ")}
                >
                  {example}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {!loading && !error && messages.length > 0 && (
        <div className="flex flex-col gap-4">
          {messages.map((message) => (
            <MessageItem key={message.id} message={message} />
          ))}

          {sending && pendingTurn && (
            <>
              <article className="flex min-w-0 justify-end px-3 sm:px-4" data-pending-message="">
                <div className="flex min-w-0 max-w-[88%] flex-col items-end gap-1">
                  <div className="min-w-0 rounded-[14px] rounded-br-[4px] border border-line bg-hover px-3.5 py-2.5 opacity-90">
                    <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">
                      {pendingTurn.content}
                    </p>
                  </div>
                  <span className="text-[10.5px] text-ink-muted">
                    {OPEN_OPS_STRINGS.pendingUser}…
                  </span>
                </div>
              </article>
              <div className="flex min-w-0 items-start gap-2.5 px-3 sm:px-4" role="status">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-[9px] bg-brand-soft text-brand"
                >
                  <SparklesIcon size={14} />
                </span>
                <div className="flex min-w-0 items-center gap-2 rounded-[12px] border border-line bg-subtle px-3 py-2 text-[12px] text-ink-secondary">
                  <span
                    aria-hidden="true"
                    className="size-3.5 animate-spin rounded-full border-2 border-line-strong border-t-brand motion-reduce:animate-none"
                  />
                  {OPEN_OPS_STRINGS.pendingAssistant}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {!loading && !error && messages.length === 0 && sending && pendingTurn && (
        <div className="mx-auto mt-2 flex max-w-2xl flex-col gap-4 px-4">
          <article className="flex min-w-0 justify-end" data-pending-message="">
            <div className="min-w-0 max-w-[88%] rounded-[14px] rounded-br-[4px] border border-line bg-hover px-3.5 py-2.5">
              <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink">
                {pendingTurn.content}
              </p>
            </div>
          </article>
          <div className="flex items-start gap-2.5" role="status">
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-[9px] bg-brand-soft text-brand"
            >
              <SparklesIcon size={14} />
            </span>
            <div className="flex items-center gap-2 rounded-[12px] border border-line bg-subtle px-3 py-2 text-[12px] text-ink-secondary">
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-line-strong border-t-brand motion-reduce:animate-none"
              />
              {OPEN_OPS_STRINGS.pendingAssistant}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
