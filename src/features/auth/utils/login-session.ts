const LOGIN_SESSION_KEY = "operix.login-session";

const createSessionId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const storage = (): Storage | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

/**
 * Per-tab login session identity used by one-presentation-per-login alerts.
 *
 * sessionStorage survives reloads within the tab (so refreshing does not
 * re-open an unchanged alert) and is cleared on sign-out; a new sign-in rotates
 * the id so unresolved risk can alert again on the later login.
 */
export const getOrCreateLoginSessionId = (): string => {
  const store = storage();
  if (!store) return "memory";
  const existing = store.getItem(LOGIN_SESSION_KEY);
  if (existing) return existing;
  const created = createSessionId();
  store.setItem(LOGIN_SESSION_KEY, created);
  return created;
};

export const rotateLoginSessionId = (): string => {
  const store = storage();
  const created = createSessionId();
  try {
    store?.setItem(LOGIN_SESSION_KEY, created);
  } catch {
    // Storage can be unavailable in privacy modes; the caller still gets an id.
  }
  return created;
};

export const clearLoginSessionId = (): void => {
  try {
    storage()?.removeItem(LOGIN_SESSION_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
};

export const LOGIN_SESSION_STORAGE_KEY = LOGIN_SESSION_KEY;
