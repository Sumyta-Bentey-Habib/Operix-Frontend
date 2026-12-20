import React from "react";
import type { ChatMessage } from "../../types/connect.types";
import {
  ConnectAvatar,
  ConnectBadge,
  CONNECT_FOCUS_RING,
} from "../ConnectPrimitives/ConnectPrimitives";
import { MessageReactions } from "../MessageReactions/MessageReactions";
import { formatMessageBody, formatMessageTime, getRoleLabel } from "../../utils/connect-format";

export type PendingMessageStatus = "SENDING" | "FAILED";

export interface PendingMessage {
  clientMessageId: string;
  body: string;
  authorName: string;
  createdAt: string;
  status: PendingMessageStatus;
  errorMessage?: string;
}

export interface MessageItemProps {
  message: ChatMessage;
  viewerId: string;
  grouped: boolean;
  onToggleReaction: (message: ChatMessage, emoji: string, reactedByViewer: boolean) => void;
  reactionsDisabled?: boolean;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  viewerId,
  grouped,
  onToggleReaction,
  reactionsDisabled = false,
}) => {
  const isOwn = message.author.id === viewerId;

  return (
    <article
      className={[
        "group flex gap-3 px-3 py-0.5 sm:px-4",
        grouped ? "" : "pt-2",
        "hover:bg-subtle/60",
      ].join(" ")}
      data-message-id={message.id}
    >
      <div className="w-9 shrink-0">
        {!grouped && (
          <ConnectAvatar name={message.author.name} size="md" decorative className="mt-0.5" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        {!grouped && (
          <header className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[13px] font-semibold text-ink">
              {message.author.name}
              {isOwn && <span className="sr-only"> (you)</span>}
            </span>
            {message.author.role !== "MEMBER" && (
              <ConnectBadge tone={message.author.role === "SUPER_ADMIN" ? "brand" : "neutral"}>
                {getRoleLabel(message.author.role)}
              </ConnectBadge>
            )}
            <time
              dateTime={message.createdAt}
              className="text-[11px] text-ink-muted"
              title={new Date(message.createdAt).toLocaleString()}
            >
              {formatMessageTime(message.createdAt)}
            </time>
          </header>
        )}

        <p className="mt-0.5 whitespace-pre-wrap break-words text-[13.5px] leading-[1.45] text-ink">
          {formatMessageBody(message.body)}
        </p>

        <MessageReactions
          reactions={message.reactions}
          disabled={reactionsDisabled}
          onToggle={(emoji, reactedByViewer) => onToggleReaction(message, emoji, reactedByViewer)}
        />
      </div>
    </article>
  );
};

export interface PendingMessageItemProps {
  pending: PendingMessage;
  onRetry: (clientMessageId: string) => void;
}

export const PendingMessageItem: React.FC<PendingMessageItemProps> = ({ pending, onRetry }) => (
  <article
    className="flex gap-3 px-3 py-1 opacity-90 sm:px-4"
    data-client-message-id={pending.clientMessageId}
  >
    <div className="w-9 shrink-0">
      <ConnectAvatar name={pending.authorName} size="md" decorative className="mt-0.5" />
    </div>
    <div className="min-w-0 flex-1">
      <header className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="truncate text-[13px] font-semibold text-ink">
          {pending.authorName}
          <span className="sr-only"> (you)</span>
        </span>
        <span className="text-[11px] text-ink-muted">Sending…</span>
      </header>
      <p className="mt-0.5 whitespace-pre-wrap break-words text-[13.5px] leading-[1.45] text-ink">
        {formatMessageBody(pending.body)}
      </p>

      {pending.status === "FAILED" && (
        <p
          role="status"
          className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--destructive)]"
        >
          <span>{pending.errorMessage ?? "This message was not sent."}</span>
          <button
            type="button"
            onClick={() => onRetry(pending.clientMessageId)}
            className={[
              "rounded border border-[rgba(239,68,68,0.4)] px-1.5 py-0.5 font-semibold hover:bg-brand-soft",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          >
            Retry
          </button>
        </p>
      )}
    </div>
  </article>
);
