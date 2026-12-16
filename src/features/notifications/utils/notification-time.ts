import { formatDisplayDate } from "@/utils/date";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

/**
 * UI-N1 — compact relative timestamp for notification surfaces.
 *
 * The dropdown is a preview, so it shows elapsed time ("4m", "3h", "2d") and
 * falls back to the shared absolute date once a notification is older than a
 * week. `now` is injectable so the formatter is deterministic in tests instead
 * of depending on the wall clock.
 *
 * A timestamp in the future (client clock skew) reads as "now" rather than a
 * negative value.
 */
export const formatRelativeTime = (value: string, now: number = Date.now()): string => {
  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) {
    return "";
  }

  const elapsed = now - timestamp;

  if (elapsed < MINUTE_MS) {
    return "now";
  }

  if (elapsed < HOUR_MS) {
    return `${Math.max(1, Math.floor(elapsed / MINUTE_MS))}m`;
  }

  if (elapsed < DAY_MS) {
    return `${Math.floor(elapsed / HOUR_MS)}h`;
  }

  if (elapsed < WEEK_MS) {
    return `${Math.floor(elapsed / DAY_MS)}d`;
  }

  return formatDisplayDate(value);
};
