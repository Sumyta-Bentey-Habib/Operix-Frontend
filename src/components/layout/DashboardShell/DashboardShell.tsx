"use client";

import React, { ReactNode, useCallback, useRef, useState } from "react";
import { AppSidebar } from "../AppSidebar";
import { UtilityHeader } from "../UtilityHeader";
import { DashboardHeader } from "../DashboardHeader";
import { useDynamicDocumentTitle } from "@/hooks/useDynamicDocumentTitle";
import { TodoFloatingButton } from "@/features/todos";
import { AskOperixPanel } from "@/features/assistant";

export interface DashboardShellProps {
  children: ReactNode;
  /**
   * Route-derived destination id, historically forwarded to the navbar.
   *
   * Navigation is now pathname-authoritative; this prop is used for the
   * document title and as a no-pathname fallback only, so a stale value can no
   * longer contradict the URL.
   */
  activeTab?: string;
  className?: string;
  /** Retained for API compatibility. The sidebar closes itself on navigation. */
  onTabChange?: (tabId: string) => void;
  header?: ReactNode;
  hideHeader?: boolean;
  title?: string;
}

const MAIN_CONTENT_CLASSNAME = [
  "mx-auto flex w-full max-w-[1600px] flex-col",
  "overflow-x-hidden px-3 py-4 sm:px-4 sm:py-5 lg:px-6 xl:px-8 xl:py-7",
].join(" ");

/**
 * Application shell.
 *
 * Persists across every authenticated page: a collapsible left sidebar for
 * navigation and a compact utility header for actions. The legacy horizontal
 * navigation bar is gone; the page content area is unchanged.
 */
export const DashboardShell: React.FC<DashboardShellProps> = ({
  children,
  activeTab = "dashboard",
  className,
  header,
  hideHeader = false,
  title,
}) => {
  const [isAskOperixOpen, setIsAskOperixOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useDynamicDocumentTitle({ activeTab, title });

  const openMobileNav = useCallback(() => setIsMobileNavOpen(true), []);
  const closeMobileNav = useCallback(() => setIsMobileNavOpen(false), []);

  const renderHeader = () => {
    if (hideHeader || header === null) return null;
    return header ?? <DashboardHeader />;
  };

  const rootClassName = ["min-h-screen w-full bg-canvas", className].filter(Boolean).join(" ");

  return (
    <div className={rootClassName}>
      <div className="flex min-h-screen w-full">
        <AppSidebar
          mobileOpen={isMobileNavOpen}
          onCloseMobile={closeMobileNav}
          mobileTriggerRef={menuButtonRef}
        />

        {/* `inert` removes the whole background subtree from focus order and
            pointer/tab interaction while the drawer is open, which `aria-hidden`
            alone cannot do. It is applied to this sibling wrapper and never to
            an ancestor of the drawer, so the drawer stays interactive. */}
        <div
          aria-hidden={isMobileNavOpen || undefined}
          inert={isMobileNavOpen || undefined}
          className="flex min-w-0 flex-1 flex-col"
        >
          <UtilityHeader
            activeTabId={activeTab}
            onAskOperix={() => setIsAskOperixOpen(true)}
            onOpenMobileNav={openMobileNav}
            mobileOpen={isMobileNavOpen}
            menuButtonRef={menuButtonRef}
          />

          <main className={MAIN_CONTENT_CLASSNAME}>
            {renderHeader()}
            {children}
          </main>
        </div>
      </div>

      {/* The floating action button is also background content: it sits outside
          the content column and would otherwise stay tabbable behind the drawer. */}
      <div inert={isMobileNavOpen || undefined}>
        <TodoFloatingButton />
      </div>
      <AskOperixPanel open={isAskOperixOpen} onClose={() => setIsAskOperixOpen(false)} />
    </div>
  );
};
