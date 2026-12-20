"use client";

import React from "react";
import { LockIcon, SparklesIcon } from "@/components/icons";
import { OPEN_OPS_STRINGS } from "../../constants/open-ops-constants";

export const AccountBlockedState: React.FC<{ status: "INACTIVE" | "SUSPENDED" }> = ({ status }) => (
  <section
    className="flex flex-1 items-center justify-center rounded-[14px] border border-line bg-elevated p-6"
    data-open-ops-account-blocked={status}
  >
    <div role="alert" className="max-w-md text-center">
      <span
        aria-hidden="true"
        className="mx-auto mb-3 grid size-11 place-items-center rounded-[12px] border border-line bg-subtle text-ink-muted"
      >
        <LockIcon size={19} />
      </span>
      <h1 className="text-[17px] font-bold text-ink">{OPEN_OPS_STRINGS.pageTitle}</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
        {status === "SUSPENDED"
          ? OPEN_OPS_STRINGS.accountSuspended
          : OPEN_OPS_STRINGS.accountInactive}
      </p>
    </div>
  </section>
);

export const OpenOpsNotice: React.FC<{ message: string; onDismiss: () => void }> = ({
  message,
  onDismiss,
}) => (
  <div
    role="status"
    className="mx-3 mt-2 flex items-center justify-between gap-2 rounded-[10px] border border-line bg-subtle px-2.5 py-2 sm:mx-4"
  >
    <p className="min-w-0 break-words text-[12px] text-ink-secondary">{message}</p>
    <button
      type="button"
      onClick={onDismiss}
      className="shrink-0 rounded-[7px] px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {OPEN_OPS_STRINGS.dismiss}
    </button>
  </div>
);

export const OpenOpsLoadingShell: React.FC = () => (
  <div className="flex flex-1 flex-col items-center justify-center rounded-[14px] border border-line bg-elevated p-6">
    <span
      aria-hidden="true"
      className="grid size-10 place-items-center rounded-[12px] bg-brand-soft text-brand"
    >
      <SparklesIcon size={18} />
    </span>
    <p role="status" className="mt-3 text-[12.5px] text-ink-secondary">
      Loading Open Ops…
    </p>
  </div>
);
