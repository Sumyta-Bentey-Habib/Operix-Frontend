import React, { useMemo } from "react";
import { LockIcon, MailIcon, PlusIcon, SearchIcon } from "@/components/icons";
import type {
  ChatChannelListItem,
  ChatConversation,
  ConnectPresenceDisplay,
} from "../../types/connect.types";
import {
  CONNECT_FOCUS_RING,
  ConnectAvatar,
  ConnectPresenceDot,
  ConnectSkeleton,
  ConnectUnavailableControl,
} from "../ConnectPrimitives/ConnectPrimitives";
import { formatMessageTime, truncateText } from "../../utils/connect-format";

export interface ConversationSidebarProps {
  viewerId: string;
  conversations: ChatConversation[];
  channels: ChatChannelListItem[];
  selectedId: string | null;
  loading: boolean;
  error: string | null;
  presenceFor: (userId: string) => ConnectPresenceDisplay;
  onSelectConversation: (conversationId: string) => void;
  onSelectChannelPreview: (channel: ChatChannelListItem) => void;
  onNewMessage: () => void;
  onCreateChannel: () => void;
  onBrowseChannels: () => void;
  onOpenSearch: () => void;
  onOpenInbox: () => void;
  onRetry: () => void;
  className?: string;
}

const rowClassName = (active: boolean): string =>
  [
    "group flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-1 text-start transition-colors duration-150 motion-reduce:transition-none",
    CONNECT_FOCUS_RING,
    active
      ? "bg-brand-soft text-[var(--primary-emerald-dark)] dark:bg-[linear-gradient(90deg,#4a1117,#250a0d)] dark:text-white"
      : "text-ink-secondary hover:bg-hover hover:text-ink",
  ].join(" ");

const UnreadBadge: React.FC<{ count: number }> = ({ count }) =>
  count > 0 ? (
    <span className="ms-auto inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-ink-onbrand">
      {count > 99 ? "99+" : count}
    </span>
  ) : null;

const SectionHeader: React.FC<{
  title: string;
  onAdd: () => void;
  addLabel: string;
  browse?: { label: string; onClick: () => void };
}> = ({ title, onAdd, addLabel, browse }) => (
  <div className="flex items-center justify-between px-1.5 pb-1 pt-3">
    <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
      {title}
    </h3>
    <div className="flex items-center gap-1">
      {browse && (
        <button
          type="button"
          onClick={browse.onClick}
          className={[
            "rounded-md px-1.5 py-0.5 text-[11px] font-medium text-ink-muted hover:bg-hover hover:text-ink",
            CONNECT_FOCUS_RING,
          ].join(" ")}
        >
          {browse.label}
        </button>
      )}
      <button
        type="button"
        onClick={onAdd}
        aria-label={addLabel}
        title={addLabel}
        className={[
          "grid size-6 place-items-center rounded-md text-ink-muted hover:bg-hover hover:text-ink",
          CONNECT_FOCUS_RING,
        ].join(" ")}
      >
        <PlusIcon size={14} />
      </button>
    </div>
  </div>
);

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  viewerId,
  conversations,
  channels,
  selectedId,
  loading,
  error,
  presenceFor,
  onSelectConversation,
  onSelectChannelPreview,
  onNewMessage,
  onCreateChannel,
  onBrowseChannels,
  onOpenSearch,
  onOpenInbox,
  onRetry,
  className,
}) => {
  const channelById = useMemo(() => {
    const map = new Map<string, ChatChannelListItem>();
    for (const channel of channels) map.set(channel.id, channel);
    return map;
  }, [channels]);

  const joinedChannels = useMemo(
    () =>
      conversations
        .filter((conversation) => conversation.channel !== null)
        .sort((left, right) => {
          const leftAt = left.lastMessageAt ? Date.parse(left.lastMessageAt) : 0;
          const rightAt = right.lastMessageAt ? Date.parse(right.lastMessageAt) : 0;
          return rightAt - leftAt;
        }),
    [conversations],
  );

  const directMessages = useMemo(
    () =>
      conversations
        .filter((conversation) => conversation.type === "DIRECT")
        .sort((left, right) => {
          const leftAt = left.lastMessageAt ? Date.parse(left.lastMessageAt) : 0;
          const rightAt = right.lastMessageAt ? Date.parse(right.lastMessageAt) : 0;
          return rightAt - leftAt;
        }),
    [conversations],
  );

  const discoverableChannels = useMemo(
    () => channels.filter((channel) => !channel.joined && channel.canJoin),
    [channels],
  );

  const totalUnread = useMemo(
    () => conversations.reduce((total, conversation) => total + conversation.unreadCount, 0),
    [conversations],
  );

  return (
    <aside
      aria-label="Connect navigation"
      className={[
        "flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] border border-line bg-elevated",
        className ?? "",
      ].join(" ")}
    >
      <div className="shrink-0 border-b border-line px-3 pt-3">
        <div className="flex items-center gap-1" aria-label="Connect workspace views">
          <span
            aria-current="page"
            className="relative inline-flex h-9 items-center gap-1.5 px-1.5 text-[13px] font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand"
          >
            <span aria-hidden="true" className="grid size-4 grid-cols-2 gap-0.5">
              <span className="rounded-[2px] bg-current" />
              <span className="rounded-[2px] bg-current" />
              <span className="rounded-[2px] bg-current" />
              <span className="rounded-[2px] bg-current" />
            </span>
            Workspace
          </span>
          <span
            aria-disabled="true"
            title="Threads are not part of the approved Connect contract yet."
            className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 px-2 text-[13px] font-medium text-ink-muted opacity-60"
          >
            Threads
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className={[
            "mb-3 mt-2 flex h-9 w-full items-center gap-2 rounded-[10px] border border-line bg-field px-2.5 text-start text-[12.5px] text-ink-muted",
            "hover:border-line-strong hover:text-ink-secondary",
            CONNECT_FOCUS_RING,
          ].join(" ")}
        >
          <SearchIcon size={15} />
          <span className="min-w-0 flex-1 truncate">Search in Connect…</span>
          <kbd className="rounded border border-line px-1 py-0.5 text-[9px] font-semibold text-ink-muted">
            Ctrl F
          </kbd>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 [scrollbar-width:thin]">
        <div className="mt-2 flex flex-col gap-0.5">
          <button type="button" onClick={onOpenInbox} className={rowClassName(false)}>
            <span aria-hidden="true" className="grid size-5 place-items-center text-ink-muted">
              <MailIcon size={16} />
            </span>
            <span className="flex-1 text-[13px] font-medium">Inbox</span>
            <UnreadBadge count={totalUnread} />
          </button>

          <ConnectUnavailableControl
            label="Mentions"
            reason="Mentions are not part of the approved Connect contract yet."
            className="border-transparent"
          />
          <ConnectUnavailableControl
            label="Saved"
            reason="Saved messages are not part of the approved Connect contract yet."
            className="border-transparent"
          />
          <ConnectUnavailableControl
            label="Announcements"
            reason="Announcements are not part of the approved Connect contract yet."
            className="border-transparent"
          />
        </div>

        <SectionHeader
          title="Channels"
          addLabel="Create a channel"
          onAdd={onCreateChannel}
          browse={{ label: "Browse", onClick: onBrowseChannels }}
        />

        {loading && conversations.length === 0 ? (
          <div className="px-2 py-3">
            <ConnectSkeleton lines={4} />
          </div>
        ) : error && conversations.length === 0 ? (
          <div className="px-2 py-3 text-xs text-ink-muted">
            <p>Channels could not be loaded.</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 font-semibold text-brand hover:underline"
            >
              Retry
            </button>
          </div>
        ) : joinedChannels.length === 0 && discoverableChannels.length === 0 ? (
          <p className="px-2.5 py-1 text-xs text-ink-muted">No channels yet.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {joinedChannels.map((conversation) => {
              const channel = channelById.get(conversation.id);
              const name = conversation.channel?.name ?? conversation.title;
              const active = selectedId === conversation.id;

              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conversation.id)}
                    aria-current={active ? "true" : undefined}
                    className={rowClassName(active)}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-5 shrink-0 place-items-center text-[15px] font-semibold text-ink-muted"
                    >
                      #
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{name}</span>
                    {channel?.visibility === "PRIVATE" && (
                      <LockIcon size={13} className="shrink-0 text-ink-muted" />
                    )}
                    <UnreadBadge count={conversation.unreadCount} />
                  </button>
                </li>
              );
            })}

            {discoverableChannels.map((channel) => (
              <li key={channel.id}>
                <button
                  type="button"
                  onClick={() => onSelectChannelPreview(channel)}
                  aria-current={selectedId === channel.id ? "true" : undefined}
                  className={rowClassName(selectedId === channel.id)}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-5 shrink-0 place-items-center text-[15px] font-semibold text-ink-muted"
                  >
                    #
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                    {channel.name}
                  </span>
                  <span className="shrink-0 text-[10px] font-medium text-ink-muted">Join</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <SectionHeader
          title="Direct Messages"
          addLabel="Start a direct message"
          onAdd={onNewMessage}
        />

        {directMessages.length === 0 && !loading ? (
          <p className="px-2.5 py-1 text-xs text-ink-muted">No direct messages yet.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {directMessages.map((conversation) => {
              const peer = conversation.participants.find(
                (participant) => participant.user.id !== viewerId,
              );
              const active = selectedId === conversation.id;
              const presence = peer ? presenceFor(peer.user.id) : "UNKNOWN";
              const preview = conversation.lastMessage?.preview ?? "No messages yet";

              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conversation.id)}
                    aria-current={active ? "true" : undefined}
                    className={rowClassName(active)}
                  >
                    <span className="relative shrink-0">
                      <ConnectAvatar name={peer?.user.name ?? conversation.title} size="sm" />
                      <ConnectPresenceDot
                        status={presence}
                        className="absolute -bottom-0.5 -right-0.5 rounded-full bg-elevated p-[1.5px]"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                          {conversation.title}
                        </span>
                        {conversation.lastMessageAt && (
                          <span className="shrink-0 text-[10px] text-ink-muted">
                            {formatMessageTime(conversation.lastMessageAt)}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-ink-muted">
                        {truncateText(preview, 46)}
                      </span>
                    </span>
                    <UnreadBadge count={conversation.unreadCount} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
};
