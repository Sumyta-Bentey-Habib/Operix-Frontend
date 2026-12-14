import React from "react";
import { ClockIcon, MoreDotsIcon, SearchIcon } from "@/components/icons";
import type {
  ChatChannelListItem,
  ChatConversation,
  ConnectPresenceDisplay,
} from "../../types/connect.types";
import {
  CONNECT_FOCUS_RING,
  ConnectAvatar,
  ConnectBadge,
  ConnectPresenceDot,
  PRESENCE_LABEL,
} from "../ConnectPrimitives/ConnectPrimitives";

export interface ConversationHeaderProps {
  conversation: ChatConversation | null;
  channelPreview: ChatChannelListItem | null;
  viewerId: string;
  peerPresence: ConnectPresenceDisplay;
  onOpenSearch: () => void;
  onOpenDetails: () => void;
  onReload: () => void;
  onOpenChannelManagement: () => void;
  onOpenBrowseChannels: () => void;
}

const PEOPLE_ICON = (
  <svg
    viewBox="0 0 24 24"
    className="size-[15px]"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const UnsupportedTab: React.FC<{ label: string; hint: string }> = ({ label, hint }) => (
  <span
    aria-disabled="true"
    title={hint}
    className="inline-flex h-8 cursor-not-allowed items-center px-1.5 text-[12.5px] font-medium text-ink-muted opacity-55"
  >
    {label}
  </span>
);

export const ConversationHeader: React.FC<ConversationHeaderProps> = ({
  conversation,
  channelPreview,
  viewerId,
  peerPresence,
  onOpenSearch,
  onOpenDetails,
  onReload,
  onOpenChannelManagement,
  onOpenBrowseChannels,
}) => {
  if (!conversation && !channelPreview) return null;

  const isChannel = Boolean(conversation?.channel || channelPreview);
  const title = conversation?.title ?? channelPreview?.name ?? "Conversation";
  const peer = conversation?.participants.find((participant) => participant.user.id !== viewerId);
  const participantCount =
    channelPreview?.participantCount ?? conversation?.participants.length ?? 0;
  const description = channelPreview?.description ?? conversation?.channel?.description ?? null;
  const subtitle = isChannel
    ? [`${participantCount} member${participantCount === 1 ? "" : "s"}`, description]
        .filter(Boolean)
        .join(" · ")
    : PRESENCE_LABEL[peerPresence];

  return (
    <header className="shrink-0 border-b border-line px-3 pt-2.5 sm:px-4">
      <div className="flex min-w-0 items-start gap-3">
        {isChannel ? (
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-line bg-subtle text-lg font-semibold text-ink"
          >
            #
          </span>
        ) : (
          <span className="relative shrink-0">
            <ConnectAvatar name={peer?.user.name ?? title} size="lg" decorative />
            <ConnectPresenceDot
              status={peerPresence}
              size="md"
              className="absolute -bottom-0.5 -right-0.5 rounded-full bg-elevated p-[2px]"
            />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="truncate text-[17px] font-semibold text-ink">{title}</h2>
            {channelPreview && !conversation && (
              <ConnectBadge tone="warning">Not joined</ConnectBadge>
            )}
          </div>
          {subtitle && <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">{subtitle}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {isChannel && (
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label={`View ${participantCount} members`}
              title="View members"
              className={[
                "inline-flex h-8 items-center gap-1 rounded-[9px] px-2 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              <span aria-hidden="true">{PEOPLE_ICON}</span>
              {participantCount}
            </button>
          )}
          {conversation && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search this conversation"
              title="Search messages"
              className={[
                "grid size-8 place-items-center rounded-[9px] text-ink-secondary hover:bg-hover hover:text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              <SearchIcon size={16} />
            </button>
          )}
          {conversation && (
            <button
              type="button"
              onClick={onReload}
              aria-label="Reload this conversation"
              title="Reload conversation"
              className={[
                "grid size-8 place-items-center rounded-[9px] text-ink-secondary hover:bg-hover hover:text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              <ClockIcon size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDetails}
            aria-label="Open conversation details"
            title="Conversation details"
            className={[
              "grid size-8 place-items-center rounded-[9px] text-ink-secondary hover:bg-hover hover:text-ink",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          >
            <MoreDotsIcon size={16} />
          </button>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-4 overflow-x-auto [scrollbar-width:none]">
        <span
          aria-current="page"
          className="relative inline-flex h-8 items-center px-0.5 text-[12.5px] font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand"
        >
          Messages
        </span>
        <UnsupportedTab
          label="Tasks"
          hint="Linked Tasks are not part of the approved Connect contract yet."
        />
        <UnsupportedTab label="Files" hint="File sharing is not part of this release." />
        <UnsupportedTab
          label="Links"
          hint="Linked content is not part of the approved Connect contract yet."
        />

        <div className="ms-auto flex items-center gap-1 pb-1">
          {isChannel && channelPreview && !conversation && (
            <button
              type="button"
              onClick={onOpenBrowseChannels}
              className={[
                "rounded-md px-2 py-1 text-[11px] font-semibold text-brand hover:underline",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              Browse channels
            </button>
          )}
          {isChannel && conversation && (
            <button
              type="button"
              onClick={onOpenChannelManagement}
              className={[
                "rounded-md px-2 py-1 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              Manage
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
