"use client";

import React from "react";
import { ChevronLeftIcon, SparklesIcon } from "@/components/icons";
import { OPEN_OPS_STRINGS } from "../../constants/open-ops-constants";
import type { AssistantConversation } from "../../types/open-ops.types";
import {
  ConversationRowActions,
  OPEN_OPS_FOCUS_RING,
} from "../ConversationSidebar/ConversationRowActions";

export interface ConversationHeaderProps {
  conversation: AssistantConversation | null;
  capabilityText: string;
  onOpenHistory: () => void;
  historyButtonRef?: React.RefObject<HTMLButtonElement | null>;
  onRename: (conversation: AssistantConversation) => void;
  onDelete: (conversation: AssistantConversation) => void;
}

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  conversation,
  capabilityText,
  onOpenHistory,
  historyButtonRef,
  onRename,
  onDelete,
}) => (
  <header className="flex shrink-0 items-start gap-2.5 border-b border-line px-3 py-2.5 sm:px-4">
    <button
      ref={historyButtonRef}
      type="button"
      onClick={onOpenHistory}
      aria-label={OPEN_OPS_STRINGS.openHistory}
      title={OPEN_OPS_STRINGS.openHistory}
      className={[
        "inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-elevated text-ink-secondary",
        "hover:bg-hover hover:text-ink lg:hidden",
        OPEN_OPS_FOCUS_RING,
      ].join(" ")}
    >
      <ChevronLeftIcon size={16} />
    </button>

    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand"
    >
      <SparklesIcon size={16} />
    </span>

    <div className="min-w-0 flex-1">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
        <h1 className="text-[15px] font-bold tracking-[-0.01em] text-ink">
          {OPEN_OPS_STRINGS.pageTitle}
        </h1>
        <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
          {OPEN_OPS_STRINGS.headerBadge}
        </span>
      </div>
      <p className="mt-0.5 break-words text-[11.5px] leading-snug text-ink-secondary">
        {OPEN_OPS_STRINGS.workspaceSubtitle}
      </p>
      <p className="mt-0.5 break-words text-[10.5px] leading-snug text-ink-muted">
        {capabilityText}
      </p>
      {conversation && (
        <p
          className="mt-0.5 truncate text-[11.5px] font-medium text-ink"
          title={conversation.title}
          data-active-conversation-title=""
        >
          {conversation.title}
        </p>
      )}
    </div>

    {conversation && (
      <ConversationRowActions
        conversationTitle={conversation.title}
        onRename={() => onRename(conversation)}
        onDelete={() => onDelete(conversation)}
        className="mt-0.5"
      />
    )}
  </header>
);
