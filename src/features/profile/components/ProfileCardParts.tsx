import type { ReactNode } from "react";

/**
 * Shared card header and label/value row for the profile tabs.
 * Tailwind only; no stylesheet is added.
 */
export function ProfileCardHeader({
  id,
  icon,
  title,
  action,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-3">
      <h2
        id={id}
        className="flex min-w-0 items-center gap-2 text-[16px] leading-tight font-semibold text-ink"
      >
        <span aria-hidden="true" className="shrink-0 text-brand">
          {icon}
        </span>
        <span className="truncate">{title}</span>
      </h2>
      {action}
    </header>
  );
}

export function ProfileRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,0.62fr)_minmax(0,1fr)] items-start gap-3 py-3">
      <dt className="text-[13px] leading-5 text-ink-secondary">{label}</dt>
      <dd className="min-w-0 text-[13px] leading-5 font-medium text-ink">{children}</dd>
    </div>
  );
}
