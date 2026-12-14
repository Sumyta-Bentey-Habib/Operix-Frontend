import React from "react";
import { LockIcon } from "@/components/icons";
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
} from "../ConnectPrimitives/ConnectPrimitives";
import { getChannelRoleLabel, getVisibilityLabel } from "../../utils/connect-format";
import { AiSummaryPanel } from "../AiSummaryPanel/AiSummaryPanel";

export interface DetailsRailProps {
  conversation: ChatConversation | null;
  channelPreview: ChatChannelListItem | null;
  viewerId: string;
  presenceFor: (userId: string) => ConnectPresenceDisplay;
  onManageChannel: () => void;
  aiFocusToken: number;
  className?: string;
}

const InfoRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-3 py-1.5">
    <span className="text-[11px] font-medium text-ink-muted">{label}</span>
    <span className="min-w-0 text-end text-[11.5px] text-ink">{children}</span>
  </div>
);

export const DetailsRail: React.FC<DetailsRailProps> = ({
  conversation,
  channelPreview,
  viewerId,
  presenceFor,
  onManageChannel,
  aiFocusToken,
  className,
}) => {
  const channel = conversation?.channel ?? null;
  const isChannel = Boolean(channel || channelPreview);
  const title = conversation?.title ?? channelPreview?.name ?? null;
  const visibility = channel?.visibility ?? channelPreview?.visibility ?? null;
  const team = channel?.team ?? channelPreview?.team ?? null;
  const owner = channel?.owner ?? channelPreview?.owner ?? null;
  const participants = conversation?.participants ?? [];
  const memberCount = channelPreview?.participantCount ?? participants.length;
  const visibleMembers = participants.slice(0, 7);

  return (
    <aside
      aria-label="Conversation details"
      className={[
        "flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] border border-line bg-elevated",
        className ?? "",
      ].join(" ")}
    >
      <div className="shrink-0 border-b border-line px-3 pt-3">
        <div className="flex items-center gap-4">
          <span
            aria-current="page"
            className="relative inline-flex h-9 items-center gap-1.5 text-[12.5px] font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand"
          >
            <span aria-hidden="true" className="size-2 rounded-full border border-brand" />
            {isChannel ? "Channel Info" : "Conversation Info"}
          </span>
          <span
            aria-disabled="true"
            title="Per-conversation activity is not part of the approved Connect contract yet."
            className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 text-[12.5px] font-medium text-ink-muted opacity-55"
          >
            <span aria-hidden="true" className="h-px w-4 bg-current" />
            Activity
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 [scrollbar-width:thin]">
        {!conversation && !channelPreview ? (
          <div className="rounded-[10px] border border-dashed border-line px-3 py-6 text-center text-[11.5px] text-ink-muted">
            Select a conversation to see its members, management controls and AI summary.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {conversation ? (
              <AiSummaryPanel
                key={conversation.id}
                conversationId={conversation.id}
                focusToken={aiFocusToken}
              />
            ) : (
              <div className="rounded-[12px] border border-line px-3 py-3 text-[11.5px] text-ink-muted">
                Join this channel to read messages and generate a summary.
              </div>
            )}

            <section className="rounded-[12px] border border-line p-3">
              <h3 className="text-[12px] font-semibold text-ink">
                {isChannel ? title : "Conversation"}
              </h3>
              <div className="mt-1 divide-y divide-line-subtle">
                {isChannel && visibility && (
                  <InfoRow label="Visibility">
                    <span className="inline-flex items-center gap-1">
                      {visibility === "PRIVATE" && <LockIcon size={10} />}
                      {getVisibilityLabel(visibility)}
                    </span>
                  </InfoRow>
                )}
                {isChannel && team && <InfoRow label="Team">{team.name}</InfoRow>}
                {isChannel && owner && <InfoRow label="Owner">{owner.name}</InfoRow>}
                {!isChannel && (
                  <InfoRow label="Type">
                    <ConnectBadge tone="neutral">Direct message</ConnectBadge>
                  </InfoRow>
                )}
                {!isChannel && conversation && (
                  <InfoRow label="Participants">{participants.length}</InfoRow>
                )}
                {channelPreview && !conversation && (
                  <InfoRow label="Status">
                    <ConnectBadge tone="warning">Not joined</ConnectBadge>
                  </InfoRow>
                )}
              </div>
            </section>

            <section className="rounded-[12px] border border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[12px] font-semibold text-ink">
                  Members
                  <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10px] text-ink-muted">
                    {memberCount}
                  </span>
                </h3>
                {isChannel && conversation && (
                  <button
                    type="button"
                    onClick={onManageChannel}
                    className={[
                      "rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink",
                      CONNECT_FOCUS_RING,
                    ].join(" ")}
                  >
                    Manage
                  </button>
                )}
              </div>

              {visibleMembers.length === 0 ? (
                <p className="mt-2 text-[11px] text-ink-muted">
                  Member details are available after you join this conversation.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {visibleMembers.map((participant) => {
                    const isSelf = participant.user.id === viewerId;
                    return (
                      <span
                        key={participant.user.id}
                        className="relative"
                        title={`${participant.user.name}${
                          isSelf ? " (you)" : ""
                        } · ${getChannelRoleLabel(participant.role)}`}
                      >
                        <ConnectAvatar name={participant.user.name} size="sm" decorative />
                        <ConnectPresenceDot
                          status={presenceFor(participant.user.id)}
                          className="absolute -bottom-0.5 -right-0.5 rounded-full bg-elevated p-[1.5px]"
                        />
                      </span>
                    );
                  })}
                  {participants.length > visibleMembers.length && (
                    <span className="grid size-8 place-items-center rounded-full border border-line bg-subtle text-[10px] font-semibold text-ink-muted">
                      +{participants.length - visibleMembers.length}
                    </span>
                  )}
                </div>
              )}
            </section>

            <p className="px-1 text-[10px] leading-relaxed text-ink-muted">
              Pinned messages, linked tasks and per-conversation activity are shown in the reference
              but are not part of the approved Connect contract, so they are not simulated here.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
