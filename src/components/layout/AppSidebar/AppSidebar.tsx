"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ContactsIcon,
  DocumentsIcon,
  LogoIcon,
  MailIcon,
  ShieldCheckIcon,
  TodoIcon,
  WorkspaceIcon,
} from "@/components/icons";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";
import {
  buildSidebarSections,
  canSeeGuide,
  GUIDE_DESTINATION,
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
  onAskOperix?: () => void;
}

export const MOBILE_NAVIGATION_ID = "app-mobile-navigation";

const OUTLINE_PATHS: Record<string, string> = {
  dashboard: "M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10",
  tasks: "M9 11l3 3 9-9M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11",
  kpi: "M4 20h3v-7H4zM10.5 20h3V4h-3zM17 20h3V9h-3z",
  // UI-CAL-S1: Members is a pair of people (lucide `users-round`)...
  members:
    "M18 21a8 8 0 0 0-16 0M10 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3",
  // ...while Teams is a network of connected nodes (lucide `network`). The two
  // ids used to share a near-identical group glyph and were hard to tell apart.
  teams: "M16 16h6v6h-6zM2 16h6v6H2zM9 2h6v6H9zM5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8",
  history: "M2 12h5l3-8 4 16 3-8h5",
  connect: "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-4 2.5V16.5A8.5 8.5 0 1 1 21 11.5Z",
  inventory: "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  ask: "M10 5.5c.9 4.4 2.6 6.1 7 7-4.4.9-6.1 2.6-7 7-.9-4.4-2.6-6.1-7-7 4.4-.9 6.1-2.6 7-7ZM18.5 2c.4 2 1.1 2.7 3 3-1.9.4-2.6 1.1-3 3-.4-1.9-1.1-2.6-3-3 1.9-.3 2.6-1 3-3Z",
  guide: "M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15",
};

const NAV_ICONS: Record<string, React.FC<{ size?: number; className?: string }>> = {
  reports: DocumentsIcon,
  members: ContactsIcon,
  admins: ShieldCheckIcon,
  contacts: MailIcon,
  documents: DocumentsIcon,
  todos: TodoIcon,
};

const renderNavIcon = (id: string): React.ReactElement => {
  if (OUTLINE_PATHS[id]) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={OUTLINE_PATHS[id]} />
      </svg>
    );
  }
  const Icon = NAV_ICONS[id] ?? WorkspaceIcon;
  return <Icon size={20} />;
};

/** Shared by the desktop rail and the mobile drawer so both stay in step. */
const navLinkClassName = (active: boolean, collapsed: boolean, dense = false): string =>
  [
    "group relative flex w-full items-center gap-5 rounded-[10px] text-start text-base",
    "transition-colors duration-150 motion-reduce:transition-none",
    "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
    "focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950",
    // The collapsed rail spreads down tall viewports and tightens on short ones.
    collapsed ? "min-h-[clamp(38px,4.7dvh,44px)] justify-center px-0" : "min-h-[41px] px-[18px]",
    // The Operations group sits on the reference's tighter desktop pitch.
    dense && !collapsed ? "lg:min-h-[38px]" : "",
    active
      ? [
          "bg-brand-soft font-semibold text-[var(--primary-emerald-dark)]",
          "dark:bg-linear-to-r dark:from-[#b3232c] dark:to-[#65131b] dark:text-white",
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
  dense?: boolean;
  onNavigate?: () => void;
}

const SidebarNavLink: React.FC<SidebarNavLinkProps> = ({
  item,
  active,
  collapsed,
  dense,
  onNavigate,
}) => (
  <Link
    href={item.href}
    aria-current={active ? "page" : undefined}
    title={collapsed ? item.label : undefined}
    onClick={onNavigate}
    className={navLinkClassName(active, collapsed, dense)}
  >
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
  support?: { guide: boolean; ask: () => void };
}

const SidebarNav: React.FC<SidebarNavProps> = ({
  sections,
  activeId,
  collapsed,
  onNavigate,
  support,
}) => {
  const navId = useId();
  const groupLabel = collapsed ? "sr-only" : "px-3.5 pb-1.5 text-sm font-medium text-ink-secondary";
  const railDivider = "mx-3 my-[clamp(6px,1.4dvh,12px)] h-px bg-line";

  return (
    <nav
      aria-label={APP_STRINGS.ariaLabels.mainNavigation}
      className={collapsed ? "flex flex-col" : "flex flex-col gap-3.5"}
    >
      {sections.map((section, index) => {
        const label = section.id === "primary" ? "General" : section.label;
        const headingId = `${navId}-${section.id}`;

        return (
          <div key={section.id}>
            {label && (
              <>
                {collapsed && index > 0 && <div aria-hidden="true" className={railDivider} />}
                <h2 id={headingId} className={groupLabel}>
                  {label}
                </h2>
              </>
            )}

            <ul aria-labelledby={label ? headingId : undefined} className="flex flex-col">
              {section.items.map((item) => (
                <li key={item.id}>
                  <SidebarNavLink
                    item={item}
                    active={item.id === activeId}
                    collapsed={collapsed}
                    dense={section.id === "operations"}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {support && (
        <div>
          <div aria-hidden="true" className={collapsed ? railDivider : "mx-2 mb-3 h-px bg-line"} />
          <h2 id={`${navId}-support`} className={groupLabel}>
            AI &amp; Support
          </h2>
          <ul aria-labelledby={`${navId}-support`} className="flex flex-col">
            <li>
              <button
                type="button"
                title={collapsed ? "Ask Operix" : undefined}
                onClick={support.ask}
                className={navLinkClassName(false, collapsed)}
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center"
                  aria-hidden="true"
                >
                  {renderNavIcon("ask")}
                </span>
                <span className={collapsed ? "sr-only" : "truncate"}>Ask Operix</span>
              </button>
            </li>
            {support.guide && (
              <li>
                <SidebarNavLink
                  item={GUIDE_DESTINATION}
                  active={activeId === GUIDE_DESTINATION.id}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              </li>
            )}
          </ul>
        </div>
      )}
    </nav>
  );
};

const BrandLink: React.FC<{ collapsed: boolean; onNavigate?: () => void }> = ({
  collapsed,
  onNavigate,
}) => (
  <Link
    href="/dashboard"
    onClick={onNavigate}
    className={[
      "flex min-w-0 items-center gap-3.5 rounded-[10px]",
      "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
      "focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950",
      collapsed ? "justify-center" : "",
    ].join(" ")}
  >
    <span className="flex size-10 shrink-0 items-center justify-center text-brand">
      <LogoIcon size={collapsed ? 34 : 40} />
    </span>
    {collapsed ? (
      <span className="sr-only">{APP_STRINGS.appName}</span>
    ) : (
      // UI-D05-VP1: the reference brand block is a stacked wordmark. The caption
      // is decorative, so the link's accessible name stays exactly "Operix".
      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate text-[23px] font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          {APP_STRINGS.appName}
        </span>
        <span
          aria-hidden="true"
          data-sidebar-tagline=""
          className="mt-1 truncate text-xs font-semibold tracking-[0.13em] text-brand uppercase"
        >
          {APP_STRINGS.appTagline}
        </span>
      </span>
    )}
  </Link>
);

const SidebarFooter = ({ collapsed }: { collapsed: boolean }) => {
  const ribbon = useId();
  return (
    <footer
      data-sidebar-footer=""
      className={`pointer-events-none relative flex h-12 shrink-0 items-center ${collapsed ? "justify-center" : "px-[26px]"}`}
    >
      {/* The rail shows a quieter slice of the same ribbon: its rising middle,
          which still reads as a wave at 72px; short rails drop it to keep icons clear. */}
      <svg
        viewBox={collapsed ? "96 0 120 126" : "0 0 277 126"}
        preserveAspectRatio="none"
        aria-hidden="true"
        className={[
          "absolute inset-x-0 bottom-10 w-full",
          collapsed
            ? "h-[96px] opacity-25 [@media(max-height:859px)]:hidden dark:opacity-75"
            : "h-[122px] opacity-30 dark:opacity-100",
        ].join(" ")}
      >
        <defs>
          <linearGradient id={ribbon} x1="0" y1="1" x2=".88" y2=".18">
            <stop stopColor="#73121b" stopOpacity=".22" />
            <stop offset=".48" stopColor="#f12637" stopOpacity=".85" />
            <stop offset="1" stopColor="#77151d" stopOpacity=".09" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${ribbon})`}
          d="M0 82C68 61 91 119 146 74C185 41 216 10 277 1V78C219 54 187 75 148 91C98 112 58 98 0 124Z"
        />
        <path
          fill={`url(#${ribbon})`}
          d="M0 93C73 65 98 116 149 77C191 44 228 23 277 31V52C223 42 190 67 151 90C103 119 55 88 0 115Z"
        />
        <path
          fill="none"
          stroke={`url(#${ribbon})`}
          strokeWidth="1.5"
          d="M0 82C68 61 91 119 146 74C185 41 216 10 277 1M0 122C63 100 106 110 147 82C196 48 232 27 277 31"
        />
      </svg>
      <span className={`relative text-ink-secondary ${collapsed ? "text-xs" : "text-sm"}`}>
        <span className={collapsed ? "sr-only" : undefined}>Operix </span>v1.0
      </span>
    </footer>
  );
};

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
  onAskOperix,
}) => {
  const { viewer } = useAuth();
  const pathname = usePathname();

  const activeId = resolveActiveNavId(pathname);
  const sections = buildSidebarSections(viewer);
  const support = onAskOperix ? { guide: canSeeGuide(viewer), ask: onAskOperix } : undefined;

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
    "border-line bg-white dark:border-[#28272b] dark:bg-[#0e0d10]",
    hasToggled ? "transition-[width] duration-200 ease-out motion-reduce:transition-none" : "",
    isCollapsed ? "w-[72px]" : "w-[277px]",
  ].join(" ");

  return (
    <>
      <div
        id="app-sidebar-rail"
        data-state={isCollapsed ? "collapsed" : "expanded"}
        aria-hidden={mobileOpen || undefined}
        className={railClassName}
      >
        <div
          className={
            isCollapsed
              ? "flex h-[104px] shrink-0 flex-col items-center gap-2 pt-4"
              : "flex h-[72px] items-center justify-between gap-2 ps-[35px] pe-[13px]"
          }
        >
          <BrandLink collapsed={isCollapsed} />
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="grid size-[30px] shrink-0 place-items-center rounded-[7px] border border-line bg-subtle text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span aria-hidden="true">
              {isCollapsed ? <ChevronRightIcon size={16} /> : <ChevronLeftIcon size={16} />}
            </span>
          </button>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto px-[11px] pt-4 pb-3 [scrollbar-width:thin]">
          <SidebarNav
            sections={sections}
            activeId={activeId}
            collapsed={isCollapsed}
            support={support}
          />
        </div>

        <SidebarFooter collapsed={isCollapsed} />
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
                support={
                  support && {
                    ...support,
                    ask: () => {
                      onCloseMobile();
                      support.ask();
                    },
                  }
                }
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
