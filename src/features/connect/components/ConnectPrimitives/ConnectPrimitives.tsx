import React from "react";
import type { ConnectPresenceDisplay } from "../../types/connect.types";
import { getInitials } from "../../utils/connect-format";

/**
 * Small, shared Connect presentation primitives.
 *
 * Everything here is presentational and uses the existing semantic tokens, so
 * the workspace follows the current light/dark themes without a new stylesheet.
 */

export const CONNECT_FOCUS_RING =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const AVATAR_TONES = [
  "bg-[#b3232c]",
  "bg-[#1f4f9c]",
  "bg-[#a61e63]",
  "bg-[#0f6f66]",
  "bg-[#9a5b0b]",
  "bg-[#5b3aa6]",
  "bg-[#4b6b1f]",
  "bg-[#8f2437]",
] as const;

const toneFor = (name: string): string => {
  let total = 0;
  for (let index = 0; index < name.length; index += 1) {
    total += name.charCodeAt(index);
  }
  return AVATAR_TONES[total % AVATAR_TONES.length];
};

export type ConnectAvatarSize = "xs" | "sm" | "md" | "lg";

const AVATAR_SIZE: Record<ConnectAvatarSize, string> = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-[11px]",
  md: "size-9 text-xs",
  lg: "size-11 text-sm",
};

export interface ConnectAvatarProps {
  name: string | null | undefined;
  size?: ConnectAvatarSize;
  className?: string;
  decorative?: boolean;
}

export const ConnectAvatar: React.FC<ConnectAvatarProps> = ({
  name,
  size = "md",
  className,
  decorative = false,
}) => {
  const displayName = (name ?? "").trim() || "Unknown";
  const initials = getInitials(displayName);

  return (
    <span
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : displayName}
      className={[
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        AVATAR_SIZE[size],
        toneFor(displayName),
        className ?? "",
      ].join(" ")}
    >
      {initials}
    </span>
  );
};

const PRESENCE_DOT: Record<ConnectPresenceDisplay, string> = {
  ONLINE: "bg-[#22c55e]",
  AWAY: "bg-[#f59e0b]",
  OFFLINE: "bg-neutral-500",
  UNKNOWN: "border border-neutral-500 bg-transparent",
};

export const PRESENCE_LABEL: Record<ConnectPresenceDisplay, string> = {
  ONLINE: "Online",
  AWAY: "Away",
  OFFLINE: "Offline",
  UNKNOWN: "Presence unavailable",
};

export interface ConnectPresenceDotProps {
  status: ConnectPresenceDisplay;
  size?: "sm" | "md";
  withLabel?: boolean;
  className?: string;
}

export const ConnectPresenceDot: React.FC<ConnectPresenceDotProps> = ({
  status,
  size = "sm",
  withLabel = false,
  className,
}) => (
  <span
    className={["inline-flex items-center gap-1.5", className ?? ""].join(" ")}
    title={PRESENCE_LABEL[status]}
  >
    <span
      aria-hidden="true"
      className={[
        "inline-block shrink-0 rounded-full",
        size === "sm" ? "size-2" : "size-2.5",
        PRESENCE_DOT[status],
        status === "ONLINE" ? "shadow-[0_0_0_2px_rgba(34,197,94,0.18)]" : "",
      ].join(" ")}
    />
    {withLabel && <span className="text-[11px] text-ink-muted">{PRESENCE_LABEL[status]}</span>}
    {!withLabel && <span className="sr-only">{PRESENCE_LABEL[status]}</span>}
  </span>
);

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accentOutline";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-brand text-ink-onbrand hover:bg-brand-hover disabled:opacity-55",
  secondary: "border border-line bg-elevated text-ink hover:bg-hover disabled:opacity-55",
  ghost:
    "border border-transparent text-ink-secondary hover:bg-hover hover:text-ink disabled:opacity-55",
  danger:
    "border border-[rgba(239,68,68,0.4)] text-[var(--destructive)] hover:bg-brand-soft disabled:opacity-55",
  accentOutline:
    "border border-[rgba(239,68,68,0.5)] bg-transparent text-brand hover:bg-brand-soft disabled:opacity-55",
};

export interface ConnectButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  fullWidth?: boolean;
}

export const ConnectButton: React.FC<ConnectButtonProps> = ({
  variant = "secondary",
  size = "md",
  fullWidth = false,
  className,
  type = "button",
  ...props
}) => (
  <button
    type={type}
    className={[
      "inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors duration-150 motion-reduce:transition-none",
      size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-[13px]",
      BUTTON_VARIANT[variant],
      fullWidth ? "w-full" : "",
      CONNECT_FOCUS_RING,
      className ?? "",
    ].join(" ")}
    {...props}
  />
);

export interface ConnectIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
}

export const ConnectIconButton: React.FC<ConnectIconButtonProps> = ({
  label,
  active = false,
  className,
  type = "button",
  children,
  ...props
}) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={[
      "inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] transition-colors duration-150 motion-reduce:transition-none",
      active
        ? "bg-brand-soft text-[var(--primary-emerald-dark)] dark:text-brand"
        : "text-ink-secondary hover:bg-hover hover:text-ink",
      CONNECT_FOCUS_RING,
      className ?? "",
    ].join(" ")}
    {...props}
  >
    {children}
  </button>
);

export interface ConnectBadgeProps {
  children: React.ReactNode;
  tone?: "brand" | "neutral" | "success" | "warning" | "danger";
  className?: string;
}

const BADGE_TONE: Record<NonNullable<ConnectBadgeProps["tone"]>, string> = {
  brand: "bg-brand-soft text-[var(--primary-emerald-dark)] dark:text-brand",
  neutral: "bg-subtle text-ink-secondary",
  success: "bg-[rgba(34,197,94,0.14)] text-[#15803d] dark:text-[#4ade80]",
  warning: "bg-[rgba(245,158,11,0.16)] text-[#b45309] dark:text-[#fbbf24]",
  danger: "bg-brand-soft text-[var(--destructive)]",
};

export const ConnectBadge: React.FC<ConnectBadgeProps> = ({
  children,
  tone = "neutral",
  className,
}) => (
  <span
    className={[
      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide",
      BADGE_TONE[tone],
      className ?? "",
    ].join(" ")}
  >
    {children}
  </span>
);

/** A control that the approved design shows but this release does not support. */
export const ConnectUnavailableControl: React.FC<{
  label: string;
  reason: string;
  icon?: React.ReactNode;
  className?: string;
}> = ({ label, reason, icon, className }) => (
  <span
    className={[
      "inline-flex select-none items-center gap-2 rounded-[10px] border border-line-subtle px-2.5 py-1 text-xs text-ink-muted opacity-70",
      className ?? "",
    ].join(" ")}
    title={reason}
    aria-disabled="true"
  >
    {icon}
    <span>{label}</span>
    <span className="sr-only">— {reason}</span>
  </span>
);

export const ConnectDivider: React.FC<{ className?: string }> = ({ className }) => (
  <div role="presentation" className={["h-px w-full bg-line", className ?? ""].join(" ")} />
);

export const ConnectSkeleton: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className,
}) => (
  <div
    role="status"
    aria-label="Loading Connect content"
    className={["flex flex-col gap-2", className ?? ""].join(" ")}
  >
    {Array.from({ length: lines }).map((_, index) => (
      <div
        key={index}
        aria-hidden="true"
        className="h-3 animate-pulse rounded bg-subtle motion-reduce:animate-none"
        style={{ width: `${Math.max(45, 100 - index * 14)}%` }}
      />
    ))}
  </div>
);
