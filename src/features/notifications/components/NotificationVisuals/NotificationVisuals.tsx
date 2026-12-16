import type { FC, ReactNode } from "react";
import {
  BellIcon,
  ChatBubbleIcon,
  CheckCircleIcon,
  TodoIcon,
  UserIcon,
  WorkspaceIcon,
} from "@/components/icons";
import { NOTIFICATION_STRINGS } from "../../constants/notification-strings";
import type { NotificationActionState } from "../../types/notification.types";
import { resolveNotificationIconKind } from "../../utils/notification-display";

/**
 * Inventory deliberately has no icon component in the shared set, so this reuses
 * the exact box glyph the sidebar already renders for the Inventory destination.
 */
const InventoryIcon: FC<{ size?: number }> = ({ size = 17 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 4h18v5H3zM5 9v11h14V9M10 13h4" />
  </svg>
);

const ICONS = {
  task: TodoIcon,
  team: WorkspaceIcon,
  inventory: InventoryIcon,
  registration: UserIcon,
  message: ChatBubbleIcon,
  default: BellIcon,
} as const;

/**
 * UI-N2 — one icon family shared by the dropdown preview and the full inbox.
 * The type-to-icon mapping lives in `notification-display.ts`; both surfaces
 * render this component so the same notification type can never show two
 * different glyphs.
 */
export const NotificationGlyph: FC<{ type: string; size?: number }> = ({ type, size = 17 }) => {
  const Icon = ICONS[resolveNotificationIconKind(type)];
  return <Icon size={size} />;
};

const StatusChip: FC<{ icon?: ReactNode; children: ReactNode }> = ({ icon, children }) => (
  <span
    className={[
      "inline-flex items-center gap-1 rounded-full border border-line-subtle",
      "bg-[var(--bg-card-subtle)] px-1.5 py-[3px]",
      "text-[0.66rem] font-medium leading-none text-ink-muted",
    ].join(" ")}
  >
    {icon}
    {children}
  </span>
);

/**
 * UI-N2 — neutral business-status chips shared by both notification surfaces.
 *
 * Read state and business state are independent: these chips only describe the
 * underlying job (completed vs. target unavailable) and never encode read state.
 */
export const NotificationStatusChips: FC<{
  actionState: NotificationActionState;
  hasTarget: boolean;
}> = ({ actionState, hasTarget }) => {
  if (!hasTarget || actionState === "ACTIONABLE") {
    return null;
  }

  if (actionState === "RESOLVED") {
    return (
      <StatusChip icon={<CheckCircleIcon size={11} />}>
        {NOTIFICATION_STRINGS.actions.completed}
      </StatusChip>
    );
  }

  return <StatusChip>{NOTIFICATION_STRINGS.actions.targetUnavailable}</StatusChip>;
};
