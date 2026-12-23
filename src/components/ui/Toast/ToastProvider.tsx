"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ToastTone = "positive" | "info" | "critical";

export interface ToastInput {
  title: string;
  message?: string;
  tone?: ToastTone;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastContextValue {
  showToast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const AUTO_DISMISS_MS = 6500;

const toneClasses: Record<ToastTone, string> = {
  positive: "border-positive/45 bg-positive/10 text-ink",
  info: "border-brand/40 bg-elevated text-ink",
  critical: "border-critical/45 bg-critical/10 text-ink",
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(item.id), AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss]);

  const tone = item.tone ?? "info";
  return (
    <li
      data-toast=""
      data-toast-tone={tone}
      className={`pointer-events-auto flex w-full max-w-[24rem] items-start gap-3 rounded-[12px] border px-3.5 py-3 shadow-[var(--card-shadow)] backdrop-blur-sm ${toneClasses[tone]}`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
          tone === "positive"
            ? "bg-positive/15 text-positive"
            : tone === "critical"
              ? "bg-critical/15 text-critical"
              : "bg-brand/15 text-brand"
        }`}
      >
        {tone === "positive" ? "✓" : tone === "critical" ? "!" : "i"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm leading-snug font-semibold text-ink">{item.title}</p>
        {item.message ? (
          <p className="mt-0.5 mb-0 text-xs leading-relaxed text-pretty text-ink-secondary">
            {item.message}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(item.id)}
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
      >
        ×
      </button>
    </li>
  );
}

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((input: ToastInput) => {
    const id = nextIdRef.current++;
    setToasts((current) => {
      // Avoid stacking an identical message from a rapid double action.
      const duplicate = current.find(
        (item) =>
          item.title === input.title && item.message === input.message && item.tone === input.tone,
      );
      if (duplicate) return current;
      return [...current.slice(-2), { ...input, id }];
    });
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[1200] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4"
      >
        <ul className="m-0 flex w-full list-none flex-col items-end gap-2 p-0">
          {toasts.map((item) => (
            <ToastCard key={item.id} item={item} onDismiss={dismiss} />
          ))}
        </ul>
      </div>
    </ToastContext.Provider>
  );
};

const NOOP_TOAST: ToastContextValue = { showToast: () => undefined };

export const useToast = (): ToastContextValue => useContext(ToastContext) ?? NOOP_TOAST;
