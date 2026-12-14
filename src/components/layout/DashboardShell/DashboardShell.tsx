"use client";

import React, { ReactNode, useCallback, useRef, useState } from "react";
import { AppSidebar } from "../AppSidebar";
import { UtilityHeader } from "../UtilityHeader";
import { DashboardHeader } from "../DashboardHeader";
import { useDynamicDocumentTitle } from "@/hooks/useDynamicDocumentTitle";
import { AskOperixPanel } from "@/features/assistant";
import { ConnectRealtimeProvider } from "@/features/connect";
import { AskOperixContext } from "./ask-operix-context";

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

/**
 * UI-D05-VP2: the content column is the flex remainder, never a fixed box.
 *
 * This previously clamped the page to a 1600px maximum width and centred it with
 * `mx-auto`. Measured at a 1920px viewport before the fix: the sidebar was 240px
 * expanded and 72px collapsed, but the content box was 1536px in both states -
 * collapsing merely shifted it 84px left and left a 156px empty strip on the
 * right. The cap, not the sidebar, was the owner of the missing width.
 *
 * The sidebar is a flex sibling with an explicit width and the column beside it
 * is `flex-1 min-w-0`, so `w-full` here already resolves to exactly
 * `viewport - sidebar - horizontal padding`. No margin-left offset, no `100vw`
 * and no cached sidebar width is involved, which is why collapsing reflows in a
 * single paint without a reload.
 *
 * Readable line length is a property of the text, not of the page: prose caps
 * itself in `ch` (the greeting subtitle uses `max-w-[62ch]`) and every other
 * block is a grid/flex child that wraps. No global cap is required for legibility.
 */
const MAIN_CONTENT_CLASSNAME = [
  "flex w-full min-w-0 flex-col",
  "overflow-x-hidden px-3 py-4 sm:px-4 sm:py-5 lg:px-5 lg:py-3.5",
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
  const openAskOperix = useCallback(() => setIsAskOperixOpen(true), []);

  const renderHeader = () => {
    if (hideHeader || header === null) return null;
    return header ?? <DashboardHeader />;
  };

  const rootClassName = ["min-h-screen w-full bg-canvas", className].filter(Boolean).join(" ");

  return (
    <ConnectRealtimeProvider>
      <div className={rootClassName}>
        <div className="flex min-h-screen w-full">
          <AppSidebar
            mobileOpen={isMobileNavOpen}
            onCloseMobile={closeMobileNav}
            mobileTriggerRef={menuButtonRef}
            onAskOperix={openAskOperix}
          />

          {/* `inert` removes the whole background subtree from focus order and
              pointer/tab interaction while the drawer is open, which `aria-hidden`
              alone cannot do. It is applied to this sibling wrapper and never to
              an ancestor of the drawer, so the drawer stays interactive. */}
          <div
            aria-hidden={isMobileNavOpen || undefined}
            inert={isMobileNavOpen || undefined}
            className="flex min-w-0 flex-1 flex-col"
            data-layout-content-column=""
          >
            <UtilityHeader
              activeTabId={activeTab}
              onAskOperix={openAskOperix}
              supportInSidebar
              onOpenMobileNav={openMobileNav}
              mobileOpen={isMobileNavOpen}
              menuButtonRef={menuButtonRef}
            />

            <main className={MAIN_CONTENT_CLASSNAME} data-layout-main="">
              <AskOperixContext.Provider value={openAskOperix}>
                {renderHeader()}
                {children}
              </AskOperixContext.Provider>
            </main>
          </div>
        </div>

        <AskOperixPanel open={isAskOperixOpen} onClose={() => setIsAskOperixOpen(false)} />
      </div>
    </ConnectRealtimeProvider>
  );
};
