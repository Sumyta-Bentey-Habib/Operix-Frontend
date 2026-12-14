import React from "react";
import { ChatBubbleIcon, PlusIcon, SendIcon, SparklesIcon } from "@/components/icons";
import { CONNECT_FOCUS_RING } from "../ConnectPrimitives/ConnectPrimitives";

export interface ConnectBannerProps {
  onCreateChannel: () => void;
  onNewMessage: () => void;
  onAiAssist: () => void;
  aiAssistEnabled: boolean;
}

interface BannerActionProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  disabledReason?: string;
  unsupported?: boolean;
}

const BannerAction: React.FC<BannerActionProps> = ({
  title,
  subtitle,
  icon,
  onClick,
  disabled = false,
  disabledReason,
  unsupported = false,
}) => {
  const content = (
    <>
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-[9px] border border-line-subtle bg-subtle text-ink"
      >
        {icon}
      </span>
      <span className="min-w-0 text-start">
        <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
          {title}
          {unsupported && (
            <span className="rounded-full border border-line px-1 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-ink-muted">
              Not in V1
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-[10.5px] text-ink-muted">{subtitle}</span>
      </span>
    </>
  );

  if (unsupported) {
    return (
      <div
        aria-disabled="true"
        title={disabledReason}
        className="flex min-w-0 items-center gap-2 rounded-[11px] border border-line-subtle bg-subtle/40 px-2.5 py-2 opacity-70"
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className={[
        "flex min-w-0 items-center gap-2 rounded-[11px] border border-line bg-elevated px-2.5 py-2 text-start",
        "transition-colors duration-150 motion-reduce:transition-none",
        "hover:border-line-strong hover:bg-hover disabled:cursor-not-allowed disabled:opacity-55",
        CONNECT_FOCUS_RING,
      ].join(" ")}
    >
      {content}
    </button>
  );
};

/**
 * The reference's Connect introduction band.
 *
 * Three of the four tiles map to real operations. Announcement is shown as an
 * explicitly unsupported control because the backend has no broadcast contract;
 * it is not wired to a fake action.
 */
export const ConnectBanner: React.FC<ConnectBannerProps> = ({
  onCreateChannel,
  onNewMessage,
  onAiAssist,
  aiAssistEnabled,
}) => (
  <section
    aria-labelledby="connect-title"
    className="relative hidden shrink-0 overflow-hidden rounded-[16px] border border-line bg-elevated lg:block"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_140%_at_88%_0%,rgba(220,38,38,0.20),transparent_58%)]"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-24 -top-28 hidden size-80 rotate-12 rounded-full bg-[radial-gradient(closest-side,rgba(239,68,68,0.16),transparent)] md:block"
    />

    <div className="relative flex flex-col gap-4 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:py-3">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-[13px] border border-transparent bg-brand text-ink-onbrand"
        >
          <ChatBubbleIcon size={22} />
        </span>
        <div className="min-w-0">
          <h1
            id="connect-title"
            className="truncate text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-2xl"
          >
            Operix Connect
          </h1>
          <p className="mt-0.5 text-[12.5px] text-ink-secondary">
            Communicate, collaborate, and keep your work in sync.
          </p>
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
        <BannerAction
          title="Message"
          subtitle="Start a direct chat"
          icon={<SendIcon size={17} />}
          onClick={onNewMessage}
        />
        <BannerAction
          title="Channel"
          subtitle="Create or manage"
          icon={<PlusIcon size={17} />}
          onClick={onCreateChannel}
        />
        <BannerAction
          title="Announcement"
          subtitle="Broadcast to teams"
          icon={<ChatBubbleIcon size={17} />}
          unsupported
          disabledReason="Announcements are not part of the approved Connect contract yet."
        />
        <BannerAction
          title="AI Assist"
          subtitle="Summarize, extract actions"
          icon={<SparklesIcon size={17} />}
          onClick={onAiAssist}
          disabled={!aiAssistEnabled}
          disabledReason="Select a conversation you can read to open its AI summary."
        />
      </div>
    </div>
  </section>
);
