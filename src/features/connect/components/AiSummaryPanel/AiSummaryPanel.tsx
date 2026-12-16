import React, { useEffect, useId, useMemo, useState } from "react";
import { SparklesIcon } from "@/components/icons";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { connectApi } from "../../api/connect.api";
import type { ChatSummaryResponse, ConnectSummaryRange } from "../../types/connect.types";
import { getConnectErrorMessage, getRetryAfterSeconds } from "../../utils/connect-errors";
import { localDayEndIso, localDayStartIso, truncateText } from "../../utils/connect-format";
import {
  CONNECT_FOCUS_RING,
  ConnectBadge,
  ConnectButton,
  ConnectSkeleton,
} from "../ConnectPrimitives/ConnectPrimitives";

const RANGE_OPTIONS: Array<{ value: ConnectSummaryRange; label: string }> = [
  { value: "LAST_50", label: "Last 50 messages" },
  { value: "UNREAD", label: "Unread" },
  { value: "TODAY", label: "Today" },
  { value: "CUSTOM", label: "Custom range" },
];

export interface AiSummaryPanelProps {
  conversationId: string | null;
  /** A monotonic counter the workspace bumps to move focus to this panel. */
  focusToken?: number;
}

/**
 * CONNECT-AI1 advisory summary.
 *
 * The request is explicit: it is never retried automatically, because each call
 * may consume the user's provider quota and the backend enforces its own
 * per-conversation cooldown. Model output is rendered as plain text.
 */
export const AiSummaryPanel: React.FC<AiSummaryPanelProps> = ({
  conversationId,
  focusToken = 0,
}) => {
  const [range, setRange] = useState<ConnectSummaryRange>("LAST_50");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<number | null>(null);
  const [summary, setSummary] = useState<ChatSummaryResponse | null>(null);
  const panelRef = React.useRef<HTMLElement>(null);
  const headingId = useId();

  useEffect(() => {
    if (focusToken > 0) panelRef.current?.focus();
  }, [focusToken]);

  const customValid =
    range !== "CUSTOM" ||
    (fromDate.length > 0 &&
      toDate.length > 0 &&
      (localDayStartIso(fromDate) ?? "") <= (localDayEndIso(toDate) ?? ""));

  const canGenerate = Boolean(conversationId) && !loading && customValid;

  const handleGenerate = async (): Promise<void> => {
    if (!conversationId || !canGenerate) return;

    setLoading(true);
    setError(null);
    setCooldown(null);

    try {
      const response = await connectApi.summarizeConversation(conversationId, {
        range,
        ...(range === "CUSTOM"
          ? {
              from: localDayStartIso(fromDate) ?? undefined,
              to: localDayEndIso(toDate) ?? undefined,
            }
          : {}),
      });
      setSummary(response);
    } catch (requestError) {
      setSummary(null);
      setCooldown(getRetryAfterSeconds(requestError));
      setError(getConnectErrorMessage(requestError, "The summary could not be generated."));
    } finally {
      setLoading(false);
    }
  };

  const actionItems = useMemo(() => summary?.actionItems ?? [], [summary]);

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      className="rounded-[12px] border border-[rgba(239,68,68,0.28)] bg-[linear-gradient(160deg,rgba(239,68,68,0.06),transparent_55%)] p-3 outline-none"
    >
      <div className="flex items-start gap-2">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-[8px] bg-brand-soft text-brand"
        >
          <SparklesIcon size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 id={headingId} className="text-[13px] font-semibold text-ink">
              AI Summary
            </h3>
            <ConnectBadge tone="brand">Beta</ConnectBadge>
          </div>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Advisory summary of the messages you are authorized to read.
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="col-span-2 flex min-w-0 flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
          <span>Range</span>
          <GlideSelect
            options={RANGE_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            value={range}
            onChange={(next) => setRange(next as ConnectSummaryRange)}
            disabled={!conversationId || loading}
            ariaLabel="Range"
            variant="field"
            size="auto"
            className="w-full"
            triggerClassName="h-8 w-full rounded-[8px] px-2 text-[12px] font-normal text-ink"
          />
        </div>

        {range === "CUSTOM" && (
          <>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              From
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                disabled={!conversationId || loading}
                className={[
                  "h-8 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal text-ink",
                  CONNECT_FOCUS_RING,
                ].join(" ")}
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              To
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                disabled={!conversationId || loading}
                className={[
                  "h-8 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal text-ink",
                  CONNECT_FOCUS_RING,
                ].join(" ")}
              />
            </label>
            {!customValid && (
              <p className="col-span-2 text-[10px] text-[#b45309] dark:text-[#fbbf24]">
                Choose both dates; the range cannot exceed 31 days.
              </p>
            )}
          </>
        )}
      </div>

      <ConnectButton
        variant="accentOutline"
        size="sm"
        fullWidth
        className="mt-2"
        onClick={() => void handleGenerate()}
        disabled={!canGenerate}
      >
        {loading ? "Generating…" : summary ? "Generate new summary" : "Generate summary"}
      </ConnectButton>

      {!conversationId && (
        <p className="mt-2 text-[11px] text-ink-muted">
          Select a conversation you can read to summarize it.
        </p>
      )}

      {loading && (
        <div className="mt-3">
          <ConnectSkeleton lines={4} />
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          className="mt-3 rounded-[8px] border border-[rgba(239,68,68,0.35)] bg-brand-soft px-2.5 py-2 text-[11px] text-[var(--destructive)]"
        >
          <p>{error}</p>
          {cooldown !== null && (
            <p className="mt-1 text-ink-secondary">Try again in about {cooldown} seconds.</p>
          )}
        </div>
      )}

      {summary && !loading && (
        <div className="mt-3 flex flex-col gap-3">
          {summary.messages.truncated && (
            <ConnectBadge tone="warning">Input truncated to the backend limits</ConnectBadge>
          )}

          {summary.isEmpty || !summary.summary ? (
            <p className="text-[12px] text-ink-secondary">
              No messages matched this range, so no summary was generated.
            </p>
          ) : (
            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Summary
              </h4>
              <p className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-relaxed text-ink">
                {summary.summary}
              </p>
            </div>
          )}

          {summary.highlights.length > 0 && (
            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Highlights
              </h4>
              <ul className="mt-1 flex flex-col gap-1">
                {summary.highlights.map((highlight, index) => (
                  <li
                    key={index}
                    className="flex gap-1.5 text-[11.5px] leading-relaxed text-ink-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand"
                    />
                    <span className="min-w-0 break-words">{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {actionItems.length > 0 && (
            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Action items
              </h4>
              <ul className="mt-1 flex flex-col gap-1.5">
                {actionItems.map((item, index) => (
                  <li
                    key={index}
                    className="rounded-[8px] border border-line bg-subtle/60 px-2 py-1.5 text-[11.5px] text-ink-secondary"
                  >
                    <p className="break-words text-ink">{item.action}</p>
                    {(item.ownerMentioned || item.dueDateMentioned) && (
                      <p className="mt-1 text-[10px] text-ink-muted">
                        {item.ownerMentioned ? `Owner mentioned: ${item.ownerMentioned}` : ""}
                        {item.ownerMentioned && item.dueDateMentioned ? " · " : ""}
                        {item.dueDateMentioned ? `Due mentioned: ${item.dueDateMentioned}` : ""}
                      </p>
                    )}
                    {item.sourceSequences.length > 0 && (
                      <p className="mt-0.5 text-[10px] text-ink-muted">
                        Source messages:{" "}
                        {truncateText(item.sourceSequences.map((s) => `#${s}`).join(", "), 80)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[10px] text-ink-muted">
                Action items are extracted from messages only. No Task is created.
              </p>
            </div>
          )}

          {summary.limitations.length > 0 && (
            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Limitations
              </h4>
              <ul className="mt-1 list-disc ps-4 text-[10.5px] text-ink-muted">
                {summary.limitations.map((limitation, index) => (
                  <li key={index} className="break-words">
                    {limitation}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[10px] text-ink-muted">
            {summary.messages.count} message{summary.messages.count === 1 ? "" : "s"} ·{" "}
            {summary.range.replace("_", " ")}
            {summary.meta.model ? ` · ${summary.meta.model}` : ""}
            {summary.meta.latencyMs > 0 ? ` · ${summary.meta.latencyMs} ms` : ""}
          </p>
        </div>
      )}
    </section>
  );
};
