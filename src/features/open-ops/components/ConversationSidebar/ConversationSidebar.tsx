"use client";

import React from "react";
import { ChatBubbleIcon, PlusIcon } from "@/components/icons";
import { OPEN_OPS_STRINGS } from "../../constants/open-ops-constants";
import type { AssistantConversation } from "../../types/open-ops.types";
import {
  formatConversationTimestamp,
  formatShortConversationTimestamp,
} from "../../utils/open-ops-format";
import { ConversationRowActions, OPEN_OPS_FOCUS_RING } from "./ConversationRowActions";

export interface ConversationSidebarProps {
  conversations: AssistantConversation[];
  selectedId: string | null;
  listStatus: "idle" | "loading" | "ready" | "error";
  listError: string | null;
  hasMore: boolean;
  loadingMore: boolean;
  total: number;
  creating: boolean;
  onNewChat: () => void;
  onSelect: (conversationId: string) => void;
  onRename: (conversation: AssistantConversation) => void;
  onDelete: (conversation: AssistantConversation) => void;
  onRetry: () => void;
  onLoadMore: () => void;
  className?: string;
}

const rowBase =
  "flex w-full min-w-0 items-center gap-2 rounded-[10px] border px-2.5 py-2 text-start transition-colors duration-150 motion-reduce:transition-none";

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  conversations,
  selectedId,
  listStatus,
  listError,
  hasMore,
  loadingMore,
  total,
  creating,
  onNewChat,
  onSelect,
  onRename,
  onDelete,
  onRetry,
  onLoadMore,
  className,
}) => {
  const initialLoading =
    (listStatus === "loading" || listStatus === "idle") && conversations.length === 0;
  const empty = listStatus !== "error" && !initialLoading && conversations.length === 0;

  return (
    <aside
      aria-label={OPEN_OPS_STRINGS.historyTitle}
      className={[
        "flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] border border-line bg-elevated",
        className ?? "",
      ].join(" ")}
    >
      <div className="shrink-0 border-b border-line p-3">
        <button
          type="button"
          onClick={onNewChat}
          disabled={creating}
          className={[
            "inline-flex h-10 w-full items-center justify-center gap-2 rounded-[11px] bg-brand px-3.5",
            "text-[13px] font-semibold text-ink-inverse hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60",
            OPEN_OPS_FOCUS_RING,
          ].join(" ")}
        >
          <PlusIcon size={16} />
          {creating ? OPEN_OPS_STRINGS.creatingChat : OPEN_OPS_STRINGS.newChat}
        </button>
        <p className="mt-2 text-[10.5px] leading-snug text-ink-muted">
          Private to your account. Only you can open these conversations.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-16 pt-2 [scrollbar-width:thin]">
        {initialLoading && (
          <div
            role="status"
            aria-label="Loading conversations"
            className="flex flex-col gap-2 px-1.5 py-2"
          >
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="size-7 shrink-0 animate-pulse rounded-[8px] bg-subtle motion-reduce:animate-none" />
                <span
                  aria-hidden="true"
                  className="h-3.5 animate-pulse rounded bg-subtle motion-reduce:animate-none"
                  style={{ width: `${68 - index * 8}%` }}
                />
              </div>
            ))}
          </div>
        )}

        {listStatus === "error" && conversations.length === 0 && (
          <div role="alert" className="mx-1 mt-2 rounded-[10px] border border-line bg-subtle p-3">
            <p className="text-[12px] leading-relaxed text-ink-secondary">
              {listError ?? OPEN_OPS_STRINGS.listError}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className={[
                "mt-2 rounded-[8px] border border-line px-2.5 py-1.5 text-[12px] font-semibold text-ink hover:bg-hover",
                OPEN_OPS_FOCUS_RING,
              ].join(" ")}
            >
              {OPEN_OPS_STRINGS.retry}
            </button>
          </div>
        )}

        {listStatus === "error" && conversations.length > 0 && (
          <div
            role="alert"
            className="mx-1 mb-2 flex items-center justify-between gap-2 rounded-[9px] border border-line bg-subtle px-2 py-1.5"
          >
            <span className="text-[11px] text-ink-secondary">Refresh failed.</span>
            <button
              type="button"
              onClick={onRetry}
              className={[
                "text-[11px] font-semibold text-brand hover:underline",
                OPEN_OPS_FOCUS_RING,
              ].join(" ")}
            >
              {OPEN_OPS_STRINGS.retry}
            </button>
          </div>
        )}

        {empty && (
          <div
            className="flex flex-col items-center px-3 py-8 text-center"
            data-open-ops-empty-history=""
          >
            <span
              aria-hidden="true"
              className="mb-3 grid size-10 place-items-center rounded-[12px] border border-line bg-subtle text-ink-muted"
            >
              <ChatBubbleIcon size={18} />
            </span>
            <p className="text-[12.5px] font-semibold text-ink">
              {OPEN_OPS_STRINGS.noConversationsTitle}
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-secondary">
              {OPEN_OPS_STRINGS.noConversationsBody}
            </p>
          </div>
        )}

        {conversations.length > 0 && (
          <ul className="flex flex-col gap-1" aria-label="Conversations">
            {conversations.map((conversation) => {
              const active = conversation.id === selectedId;
              const timestamp = conversation.lastMessageAt ?? conversation.updatedAt;
              return (
                <li
                  key={conversation.id}
                  className={[
                    "group flex min-w-0 items-center gap-1",
                    active
                      ? "rounded-[11px] border border-[rgba(220,38,38,0.35)] bg-brand-soft dark:border-[rgba(239,68,68,0.35)] dark:bg-[linear-gradient(90deg,rgba(74,17,23,0.9),rgba(37,10,13,0.9))]"
                      : "rounded-[11px] border border-transparent hover:bg-hover",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    aria-current={active ? "true" : undefined}
                    data-conversation-id={conversation.id}
                    className={[
                      rowBase,
                      "flex-1 border-transparent bg-transparent hover:bg-transparent",
                      active ? "text-ink" : "text-ink-secondary hover:text-ink",
                      OPEN_OPS_FOCUS_RING,
                    ].join(" ")}
                  >
                    <span
                      aria-hidden="true"
                      className={[
                        "grid size-7 shrink-0 place-items-center rounded-[8px] border",
                        active
                          ? "border-[rgba(220,38,38,0.25)] bg-elevated text-brand"
                          : "border-line bg-subtle text-ink-muted",
                      ].join(" ")}
                    >
                      <ChatBubbleIcon size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium">
                        {conversation.title}
                      </span>
                      <time
                        dateTime={timestamp}
                        title={formatConversationTimestamp(conversation)}
                        className="mt-0.5 block truncate text-[10.5px] text-ink-muted"
                      >
                        {formatShortConversationTimestamp(conversation)}
                      </time>
                    </span>
                  </button>
                  <ConversationRowActions
                    conversationTitle={conversation.title}
                    onRename={() => onRename(conversation)}
                    onDelete={() => onDelete(conversation)}
                    className="me-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
                  />
                </li>
              );
            })}
          </ul>
        )}

        {hasMore && conversations.length > 0 && (
          <div className="mt-2 px-1">
            <button
              type="button"
              onClick={onLoadMore}
              disabled={loadingMore}
              className={[
                "h-8 w-full rounded-[9px] border border-line bg-elevated text-[11.5px] font-semibold text-ink-secondary",
                "hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-60",
                OPEN_OPS_FOCUS_RING,
              ].join(" ")}
            >
              {loadingMore ? OPEN_OPS_STRINGS.loadingMore : OPEN_OPS_STRINGS.loadMore}
            </button>
          </div>
        )}

        {total > 0 && (
          <p className="mt-2 px-2 text-[10px] text-ink-muted">
            {total === 1 ? "1 conversation" : `${total} conversations`}
          </p>
        )}
      </div>
    </aside>
  );
};
