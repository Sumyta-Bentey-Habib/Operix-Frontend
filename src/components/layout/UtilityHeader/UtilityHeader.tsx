"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDownIcon,
  DocumentsIcon,
  LogoIcon,
  LogoutIcon,
  SparklesIcon,
  UserIcon,
} from "@/components/icons";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";
import { NotificationBell } from "@/features/notifications";
import { getRoleLabel } from "@/lib/auth/roles";
import { ThemeToggle } from "../ThemeToggle";
import { canSeeGuide, resolveActiveNavId } from "../navigation-view";
import { MOBILE_NAVIGATION_ID } from "../AppSidebar";
import { resolvePageContext } from "./page-context";
import { HeaderSearch } from "./HeaderSearch";

/**
 * Application utility header (UI-D03-A).
 *
 * Owns search, notifications, theme, profile and account actions. The shared
 * shell places its support controls in the sidebar; standalone headers can
 * still render those controls when there is no sidebar.
 *
 * Presentation follows the approved shell direction: neutral surfaces, a
 * restrained red accent, one 38px control height, and no decorative motion. The
 * global palette migration and the page-level redesigns belong to later batches.
 */
export interface UtilityHeaderProps {
  /** Legacy shell prop, used only when there is no pathname. */
  activeTabId?: string;
  onAskOperix?: () => void;
  supportInSidebar?: boolean;
  onOpenMobileNav: () => void;
  mobileOpen: boolean;
  menuButtonRef: React.RefObject<HTMLButtonElement | null>;
}

const FOCUS_RING = [
  "outline-none focus-visible:ring-2 focus-visible:ring-brand",
  "focus-visible:ring-offset-2 focus-visible:ring-offset-white",
  "dark:focus-visible:ring-offset-neutral-950",
].join(" ");

/**
 * Shared control geometry. `h-[38px] w-[38px] rounded-[12px]` intentionally
 * matches the existing NotificationBell and ThemeToggle styles so every utility
 * control lands on the same optical grid instead of the previous 36/38px mix.
 */
const CONTROL_BASE = [
  "inline-flex h-[38px] items-center justify-center rounded-[12px]",
  "transition-colors duration-150 motion-reduce:transition-none",
  "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
  "dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50",
  FOCUS_RING,
].join(" ");

const ICON_CONTROL_CLASSNAME = `${CONTROL_BASE} w-[38px] shrink-0`;

const PROFILE_MENU_ID = "app-profile-menu";

export const UtilityHeader: React.FC<UtilityHeaderProps> = ({
  activeTabId,
  onAskOperix,
  supportInSidebar = false,
  onOpenMobileNav,
  mobileOpen,
  menuButtonRef,
}) => {
  const { viewer, profile, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const activeId = resolveActiveNavId(pathname, activeTabId ?? null);
  const showGuide = canSeeGuide(viewer);
  const pageLabel = resolvePageContext(pathname);
  const isProfileRoute = (pathname ?? "").replace(/\/+$/, "") === "/profile";

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const menuListRef = useRef<HTMLDivElement>(null);
  // Set when a keyboard gesture opens the menu, so focus can move once the
  // menu items have actually mounted.
  const pendingFocusRef = useRef<"first" | "last" | null>(null);

  const getMenuItems = useCallback((): HTMLElement[] => {
    const root = menuListRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  }, []);

  const closeMenu = useCallback((restoreFocus: boolean): void => {
    setIsMenuOpen(false);
    pendingFocusRef.current = null;
    if (restoreFocus) profileTriggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    if (!target) return;

    const items = getMenuItems();
    if (items.length === 0) return;
    (target === "first" ? items[0] : items[items.length - 1]).focus();
  }, [isMenuOpen, getMenuItems]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (event: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        closeMenu(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      // The menu's own handler restores focus; do not double-handle or steal it.
      if (event.defaultPrevented) return;
      if (event.key === "Escape") closeMenu(true);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen, closeMenu]);

  /**
   * Menu-button keyboard model (WAI-ARIA): ArrowDown/ArrowUp open the menu and
   * land on the first/last item, and Escape closes without dropping focus.
   * Enter and Space are handled by the native button click.
   */
  const handleProfileTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isMenuOpen) {
        pendingFocusRef.current = event.key === "ArrowDown" ? "first" : "last";
        setIsMenuOpen(true);
        return;
      }
      const items = getMenuItems();
      if (items.length > 0) {
        (event.key === "ArrowDown" ? items[0] : items[items.length - 1]).focus();
      }
      return;
    }
    if (event.key === "Escape" && isMenuOpen) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleProfileMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    // Tab leaves the menu; let the browser move focus naturally.
    if (event.key === "Tab") {
      closeMenu(false);
      return;
    }

    const items = getMenuItems();
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;

    if (event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    items[nextIndex].focus();
  };

  /**
   * Identity is only ever taken from the authenticated profile or the viewer's
   * role. There is deliberately no `userId` fallback: a raw identifier must
   * never appear as a temporary name while the profile is still hydrating.
   */
  const displayName = profile?.name?.trim() || null;
  const email = profile?.email?.trim() || null;
  const roleLabel = getRoleLabel(viewer?.role ?? null);
  const headerRoleLabel = viewer?.role === "SUPER_ADMIN" ? "Super Admin" : roleLabel;
  const avatarUrl = profile?.image || null;
  const identityReady = displayName !== null;

  const initials = displayName
    ? displayName
        .split(/\s+/)
        .map((word) => word[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : null;

  const handleLogout = (): void => {
    setLogoutError(null);
    void signOut()
      .then(() => {
        router.replace("/login");
      })
      .catch((error: unknown) => {
        setLogoutError(
          error instanceof Error ? error.message : "Unable to log out. Please try again.",
        );
      });
  };

  const skeletonClassName =
    "block animate-pulse rounded bg-neutral-200 motion-reduce:animate-none dark:bg-neutral-800";

  return (
    <header
      className={[
        "sticky top-0 z-30 flex h-14 items-center gap-1.5 border-b px-2.5",
        "border-line bg-white sm:gap-2 sm:px-3 lg:h-[62px] lg:gap-3 lg:ps-6 lg:pe-5 lg:pb-1",
        "dark:border-[#28272b] dark:bg-[#0f0e11]",
      ].join(" ")}
    >
      <button
        ref={menuButtonRef}
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Open navigation menu"
        aria-expanded={mobileOpen}
        aria-controls={mobileOpen ? MOBILE_NAVIGATION_ID : undefined}
        data-header-visibility="mobile"
        className={`${ICON_CONTROL_CLASSNAME} lg:hidden`}
      >
        <span aria-hidden="true" className="flex flex-col gap-[3px]">
          <span className="block h-[2px] w-4 rounded-full bg-current" />
          <span className="block h-[2px] w-4 rounded-full bg-current" />
          <span className="block h-[2px] w-4 rounded-full bg-current" />
        </span>
      </button>

      {/* Compact brand identity. Desktop keeps branding in the sidebar only. */}
      <div
        data-header-visibility="mobile"
        className="flex min-w-0 items-center gap-2 pl-0.5 lg:hidden"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center text-brand">
          <LogoIcon size={22} />
        </span>
        <span className="hidden truncate text-[15px] font-semibold tracking-tight text-neutral-900 sm:inline dark:text-neutral-50">
          {APP_STRINGS.appName}
        </span>
      </div>

      {/* Current page context. Dynamic routes resolve to their destination. */}
      {pageLabel && (
        <div
          data-header-visibility="tablet-up"
          className="hidden min-w-0 items-center gap-2.5 md:flex lg:sr-only"
        >
          <span aria-hidden="true" className="h-4 w-[2px] shrink-0 rounded-full bg-brand" />
          <span
            data-testid="page-context-label"
            className="truncate text-[13px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-50"
          >
            {pageLabel}
          </span>
        </div>
      )}

      {/* UI-D05-VP3-A: the search field occupies the flexible middle of the
          header and collapses to a 38px icon below `lg`, so adding it cannot
          push Ask Operix, notifications or the profile menu out of the bar.
          It grows with the row instead of taking a fixed width: at 1920 it is
          the widest thing in the header, exactly as in the approved reference. */}
      <div className="flex min-w-0 flex-1 items-center px-1 sm:px-2 lg:px-0 xl:max-w-[calc(100%_-_28.5rem)]">
        <HeaderSearch onAskOperix={onAskOperix} />
      </div>

      <div
        data-header-actions=""
        className={[
          "ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-[27px]",
          "[&>div>button>svg]:lg:size-5",
          // Bell and theme glyphs match the reference's size and near-white ink.
          "lg:[&>div:first-of-type>button>svg]:size-[23px] lg:[&>div:first-of-type>button>svg]:text-ink",
          "lg:[&>button[aria-label^=Switch]_svg]:text-ink!",
        ].join(" ")}
      >
        {!supportInSidebar && (
          <button
            type="button"
            onClick={onAskOperix}
            aria-label="Ask Operix"
            title="Ask Operix"
            className={[
              // UI-D05-VP1: the reference treats Ask Operix as the one red
              // primary control in the top band. Geometry stays on the shared
              // 38px grid; only the surface adopts the brand accent.
              "inline-flex h-[38px] shrink-0 items-center justify-center gap-2 rounded-[12px] border px-2.5",
              "border-[rgba(220,38,38,0.30)] bg-brand-soft text-[var(--primary-emerald-dark)]",
              "hover:border-[rgba(220,38,38,0.45)] hover:bg-brand-muted",
              "dark:border-[rgba(239,68,68,0.35)] dark:text-brand",
              "dark:hover:border-[rgba(239,68,68,0.55)] dark:hover:bg-[rgba(239,68,68,0.22)]",
              "text-[13px] font-semibold transition-colors duration-150 motion-reduce:transition-none",
              FOCUS_RING,
            ].join(" ")}
          >
            <SparklesIcon size={16} />
            <span className="hidden sm:inline">Ask Operix</span>
          </button>
        )}

        {!supportInSidebar && showGuide && (
          <Link
            href="/guide"
            aria-label="User Guide"
            title="User Guide"
            aria-current={activeId === "guide" ? "page" : undefined}
            className={[
              ICON_CONTROL_CLASSNAME,
              activeId === "guide"
                ? "bg-brand-soft text-[var(--primary-emerald-dark)] dark:text-brand"
                : "",
            ].join(" ")}
          >
            {/* `DocumentsIcon` inherits `currentColor`; `FileDocIcon` carries a
                hard-coded pale fill that reads at ~1.1:1 on the light header. */}
            <DocumentsIcon size={18} />
          </Link>
        )}

        <NotificationBell
          ariaLabel={APP_STRINGS.ariaLabels.notifications}
          title={APP_STRINGS.actions.notifications}
        />

        <ThemeToggle size={23} />

        <div ref={menuRef} className="relative lg:-ms-[9px] lg:border-s lg:border-line lg:ps-4">
          <button
            ref={profileTriggerRef}
            type="button"
            onClick={() => setIsMenuOpen((previous) => !previous)}
            onKeyDown={handleProfileTriggerKeyDown}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            aria-controls={isMenuOpen ? PROFILE_MENU_ID : undefined}
            aria-label={APP_STRINGS.ariaLabels.userProfile}
            data-identity-state={identityReady ? "ready" : "loading"}
            className={[CONTROL_BASE, "gap-2 px-1.5 lg:h-11 lg:gap-3 lg:px-0 lg:text-ink"].join(
              " ",
            )}
          >
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt=""
                width={42}
                height={42}
                className="size-7 rounded-full object-cover lg:size-[42px]"
                unoptimized
              />
            ) : initials ? (
              <span
                aria-hidden="true"
                className={[
                  "flex h-7 w-7 items-center justify-center rounded-full",
                  "bg-brand text-[11px] font-semibold text-ink-onbrand lg:size-[42px] lg:text-lg",
                ].join(" ")}
              >
                {initials}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="size-7 animate-pulse rounded-full bg-neutral-200 motion-reduce:animate-none lg:size-[42px] dark:bg-neutral-800"
              />
            )}

            <span className="hidden min-w-0 flex-col items-start leading-tight md:flex">
              {identityReady ? (
                <span className="max-w-[10rem] truncate text-[13px] font-semibold text-ink lg:text-base">
                  {displayName}
                </span>
              ) : (
                <>
                  <span aria-hidden="true" className={`${skeletonClassName} h-3 w-24`} />
                  <span className="sr-only">Loading profile</span>
                </>
              )}
              <span className="text-[11px] text-neutral-500 lg:text-sm dark:text-neutral-300">
                {headerRoleLabel}
              </span>
            </span>

            <ChevronDownIcon
              size={15}
              className="hidden text-ink-secondary md:block lg:ms-[26px]"
            />
          </button>

          {isMenuOpen && (
            <div
              className={[
                "absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl border p-1",
                "border-neutral-200 bg-white shadow-lg dark:border-neutral-800 dark:bg-neutral-900",
              ].join(" ")}
            >
              {/* Static identity block lives outside the menu so `role="menu"`
                  contains only menuitems, which is what WAI-ARIA allows. */}
              <div className="px-3 py-2" data-identity-state={identityReady ? "ready" : "loading"}>
                {identityReady ? (
                  <>
                    <p className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {email ?? roleLabel}
                    </p>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className={`${skeletonClassName} h-3.5 w-28`} />
                    <span aria-hidden="true" className={`${skeletonClassName} mt-1.5 h-3 w-36`} />
                    <span className="sr-only">Loading profile</span>
                  </>
                )}
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 dark:text-neutral-400">
                  {roleLabel}
                </p>
              </div>

              <div
                id={PROFILE_MENU_ID}
                ref={menuListRef}
                role="menu"
                aria-label={APP_STRINGS.ariaLabels.userProfile}
                onKeyDown={handleProfileMenuKeyDown}
                className="flex flex-col"
              >
                {/* Navigation destinations come first, then the destructive
                    session action last, so Log out is never accidentally the
                    item that sits under the pointer when the menu opens. */}
                <Link
                  href="/profile"
                  role="menuitem"
                  aria-current={isProfileRoute ? "page" : undefined}
                  // The header survives navigation, so a route change owns the
                  // focus. Re-activating the current route changes nothing, so
                  // focus returns to the trigger instead of falling to <body>.
                  onClick={() => closeMenu(isProfileRoute)}
                  className={[
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm",
                    "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
                    "outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  ].join(" ")}
                >
                  <UserIcon size={16} />
                  <span>{APP_STRINGS.actions.myProfile}</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className={[
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm",
                    "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
                    "outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  ].join(" ")}
                >
                  <LogoutIcon size={16} />
                  <span>{APP_STRINGS.actions.logout}</span>
                </button>
              </div>
            </div>
          )}

          {logoutError && (
            <p
              role="alert"
              className="absolute right-0 top-full z-40 mt-2 w-64 rounded-lg bg-brand-soft px-3 py-2 text-xs text-brand"
            >
              {logoutError}
            </p>
          )}
        </div>
      </div>
    </header>
  );
};
