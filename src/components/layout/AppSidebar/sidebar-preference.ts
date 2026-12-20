/**
 * Desktop sidebar collapse preference.
 *
 * Presentation-only state: it changes no data, permission or route. It is read
 * through `useSyncExternalStore` with an explicit server snapshot, so the server
 * and the first client render agree on the default (expanded) state and
 * hydration stays deterministic.
 */

export const SIDEBAR_COLLAPSED_STORAGE_KEY = "operix.ui.sidebar.collapsed";

/** Same-tab notification; `storage` only fires in other tabs. */
const PREFERENCE_CHANGE_EVENT = "operix:sidebar-preference-change";

/** Server snapshot - a first-time visitor always starts expanded. */
export const getServerSidebarCollapsed = (): boolean => false;

const isBrowser = (): boolean =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

/** Persisted desktop preference. Absent or unreadable storage means expanded. */
export const readSidebarCollapsed = (): boolean => {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

export const writeSidebarCollapsed = (collapsed: boolean): void => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
  } catch {
    // A blocked or full storage must never break navigation.
  }
  window.dispatchEvent(new Event(PREFERENCE_CHANGE_EVENT));
};

export const subscribeSidebarCollapsed = (onStoreChange: () => void): (() => void) => {
  if (!isBrowser()) return () => undefined;

  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PREFERENCE_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PREFERENCE_CHANGE_EVENT, onStoreChange);
  };
};
