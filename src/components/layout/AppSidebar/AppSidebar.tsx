"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChartIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ContactsIcon,
  DashboardIcon,
  DocumentsIcon,
  HistoryIcon,
  LogoIcon,
  MailIcon,
  ReportsIcon,
  ShareNetworkIcon,
  ShieldCheckIcon,
  TodoIcon,
  WorkspaceIcon,
} from "@/components/icons";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";
import {
  buildSidebarSections,
  resolveActiveNavId,
  type SidebarNavItem,
  type SidebarNavSection,
} from "../navigation-view";
import {
  getServerSidebarCollapsed,
  readSidebarCollapsed,
  subscribeSidebarCollapsed,
  writeSidebarCollapsed,
} from "./sidebar-preference";
import { ThemeToggle } from "../ThemeToggle";

export interface AppSidebarProps {
  /** Mobile drawer state, owned by the shell so the trigger can live in the header. */
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** Restored to this control when the drawer closes. */
  mobileTriggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export const MOBILE_NAVIGATION_ID = "app-mobile-navigation";

const NAV_ICONS: Record<string, React.FC<{ size?: number; className?: string }>> = {
  dashboard: DashboardIcon,
  tasks: CheckCircleIcon,
  kpi: BarChartIcon,
  reports: ReportsIcon,
  members: ContactsIcon,
  teams: ShareNetworkIcon,
  admins: ShieldCheckIcon,
  contacts: MailIcon,
  inventory: WorkspaceIcon,
  documents: DocumentsIcon,
  todos: TodoIcon,
  history: HistoryIcon,
};

const renderNavIcon = (id: string): React.ReactElement => {
  const Icon = NAV_ICONS[id] ?? WorkspaceIcon;
  return <Icon size={18} />;
};

/** Shared by the desktop rail and the mobile drawer so both stay in step. */
const navLinkClassName = (active: boolean, collapsed: boolean): string =>
  [
    "group relative flex items-center gap-3 rounded-[10px] py-2 text-sm",
    "transition-colors duration-150 motion-reduce:transition-none",
    "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
    "focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950",
    collapsed ? "justify-center px-0" : "px-3",
    active
      ? [
          // The light-theme brand-soft tint lifts the background enough that
          // `text-brand` lands at 4.41:1 (AA needs 4.5). The darker brand shade
          // keeps the same accent family while clearing AA, and the dark theme
          // keeps the lighter brand red for contrast on charcoal.
          "bg-brand-soft font-semibold",
          "text-[var(--primary-emerald-dark)] dark:text-brand",
        ].join(" ")
      : [
          "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
          "dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-neutral-50",
        ].join(" "),
  ].join(" ");

interface SidebarNavLinkProps {
  item: SidebarNavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}

const SidebarNavLink: React.FC<SidebarNavLinkProps> = ({ item, active, collapsed, onNavigate }) => (
  <Link
    href={item.href}
    aria-current={active ? "page" : undefined}
    title={collapsed ? item.label : undefined}
    onClick={onNavigate}
    className={navLinkClassName(active, collapsed)}
  >
    {active && !collapsed && (
      <span
        aria-hidden="true"
        className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-brand"
      />
    )}
    <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center">
      {renderNavIcon(item.id)}
    </span>
    <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
  </Link>
);

interface SidebarNavProps {
  sections: SidebarNavSection[];
  activeId: string | null;
  collapsed: boolean;
  onNavigate?: () => void;
}

const SidebarNav: React.FC<SidebarNavProps> = ({ sections, activeId, collapsed, onNavigate }) => (
  <nav aria-label={APP_STRINGS.ariaLabels.mainNavigation} className="flex flex-col gap-1">
    {sections.map((section, index) => {
      const headingId = `sidebar-section-${section.id}`;

      return (
        <div key={section.id}>
          {section.label && (
            <>
              {collapsed && index > 0 && (
                <div
                  aria-hidden="true"
                  className="mx-2 my-2 h-px bg-neutral-200 dark:bg-neutral-800"
                />
              )}
              <h2
                id={headingId}
                className={
                  collapsed
                    ? "sr-only"
                    : "px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400"
                }
              >
                {section.label}
              </h2>
            </>
          )}

          <ul
            aria-labelledby={section.label ? headingId : undefined}
            className="flex flex-col gap-0.5"
          >
            {section.items.map((item) => (
              <li key={item.id}>
                <SidebarNavLink
                  item={item}
                  active={item.id === activeId}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      );
    })}
  </nav>
);

const BrandLink: React.FC<{ collapsed: boolean; onNavigate?: () => void }> = ({
  collapsed,
  onNavigate,
}) => (
  <Link
    href="/dashboard"
    onClick={onNavigate}
    className={[
      "flex items-center gap-2.5 rounded-[10px] px-2 py-1.5",
      "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
      "focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950",
      collapsed ? "justify-center" : "",
    ].join(" ")}
  >
    <span className="flex h-8 w-8 shrink-0 items-center justify-center text-brand">
      <LogoIcon size={26} />
    </span>
    {collapsed ? (
      <span className="sr-only">{APP_STRINGS.appName}</span>
    ) : (
      // UI-D05-VP1: the reference brand block is a stacked wordmark. The caption
      // is decorative, so the link's accessible name stays exactly "Operix".
      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate text-[15px] font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          {APP_STRINGS.appName}
        </span>
        <span
          aria-hidden="true"
          data-sidebar-tagline=""
          className="mt-1 truncate text-[9px] font-semibold tracking-[0.24em] text-brand uppercase"
        >
          {APP_STRINGS.appTagline}
        </span>
      </span>
    )}
  </Link>
);

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export const AppSidebar: React.FC<AppSidebarProps> = ({
  mobileOpen,
  onCloseMobile,
  mobileTriggerRef,
}) => {
  const { viewer } = useAuth();
  const pathname = usePathname();

  const activeId = resolveActiveNavId(pathname);
  const sections = buildSidebarSections(viewer);

  // Expanded on the server and on the first client render, then the stored
  // desktop preference is applied. This keeps hydration deterministic.
  const isCollapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    readSidebarCollapsed,
    getServerSidebarCollapsed,
  );

  // Only animate once the user has actually toggled, so restoring a persisted
  // preference after hydration does not animate a width change on first paint.
  const [hasToggled, setHasToggled] = useState(false);

  const toggleCollapsed = useCallback(() => {
    setHasToggled(true);
    writeSidebarCollapsed(!isCollapsed);
  }, [isCollapsed]);

  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const previousPathname = useRef(pathname);
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (mobileOpen) onCloseMobile();
  }, [pathname, mobileOpen, onCloseMobile]);

  // The drawer is only rendered below `lg`. If the viewport grows while it is
  // open, close it so the shell cannot stay inert with no visible drawer.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;

    const query = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent): void => {
      if (event.matches) onCloseMobile();
    };

    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, [onCloseMobile]);

  // Drawer: initial focus, Escape, focus containment, scroll lock, restoration.
  useEffect(() => {
    if (!mobileOpen) return;

    const trigger = mobileTriggerRef?.current ?? null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseMobile();
        return;
      }
      if (event.key !== "Tab") return;

      const root = drawerRef.current;
      if (!root) return;

      const focusable = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [mobileOpen, onCloseMobile, mobileTriggerRef]);

  // The rail is a flex child of a column that is at least viewport tall, so by
  // default it stretches to the full document height and scrolls out of view
  // with the page. `self-start` stops that stretch, `h-dvh` gives it an
  // explicit viewport-height box, and `sticky top-0` pins it to the scrollport
  // so the nav and the collapse control stay reachable while the page scrolls.
  // The nav column keeps its own `overflow-y-auto` for rail-local scrolling.
  const railClassName = [
    "hidden shrink-0 flex-col border-r lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start",
    "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950",
    hasToggled ? "transition-[width] duration-200 ease-out motion-reduce:transition-none" : "",
    isCollapsed ? "w-[72px]" : "w-60",
  ].join(" ");

  return (
    <>
      <div
        id="app-sidebar-rail"
        data-state={isCollapsed ? "collapsed" : "expanded"}
        aria-hidden={mobileOpen || undefined}
        className={railClassName}
      >
        <div className={isCollapsed ? "flex justify-center px-2 py-3" : "px-3 py-3"}>
          <BrandLink collapsed={isCollapsed} />
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-3">
          <SidebarNav sections={sections} activeId={activeId} collapsed={isCollapsed} />
        </div>

        <div className="border-t border-neutral-200 px-2 py-2 dark:border-neutral-800">
          <button
            type="button"
            onClick={toggleCollapsed}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={navLinkClassName(false, isCollapsed)}
          >
            <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center">
              {isCollapsed ? <ChevronRightIcon size={16} /> : <ChevronLeftIcon size={16} />}
            </span>
            <span className={isCollapsed ? "sr-only" : "truncate"}>
              {isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            role="presentation"
            onClick={onCloseMobile}
            aria-hidden="true"
            className="absolute inset-0 bg-neutral-950/60"
          />

          <div
            id={MOBILE_NAVIGATION_ID}
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className={[
              "relative flex h-full w-[280px] max-w-[85vw] flex-col",
              "border-r border-neutral-200 bg-white shadow-xl",
              "dark:border-neutral-800 dark:bg-neutral-950",
            ].join(" ")}
          >
            <div className="flex items-center justify-between px-3 py-3">
              <BrandLink collapsed={false} onNavigate={onCloseMobile} />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onCloseMobile}
                title="Close navigation menu"
                className={[
                  "flex h-9 w-9 items-center justify-center rounded-[10px]",
                  "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
                  "dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-50",
                  "outline-none focus-visible:ring-2 focus-visible:ring-brand",
                ].join(" ")}
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  ✕
                </span>
                <span className="sr-only">Close navigation menu</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-4">
              <SidebarNav
                sections={sections}
                activeId={activeId}
                collapsed={false}
                onNavigate={onCloseMobile}
              />
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 dark:border-neutral-800">
              <span className="text-sm text-neutral-600 dark:text-neutral-400">Appearance</span>
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
