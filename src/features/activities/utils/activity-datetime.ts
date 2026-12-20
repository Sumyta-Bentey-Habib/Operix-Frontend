/**
 * Local date-time helpers for the Activity From/To filters.
 *
 * The Activity date filters are minute-precision local values in the
 * unambiguous `YYYY-MM-DDTHH:mm` form (the same value shape the previous
 * `datetime-local` inputs produced). They are parsed by integer parts and
 * constructed with the local `Date` constructor - never `new Date(string)` -
 * so a selected local time serializes to the exact instant the viewer meant,
 * independent of the host timezone offset or daylight-saving boundary.
 */

const LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface ActivityDateTimeParts {
  year: number;
  /** 1-12. */
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const padTwo = (value: number): string => String(value).padStart(2, "0");

const padYear = (value: number): string => String(value).padStart(4, "0");

const buildLocalDate = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date | null => {
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }
  return date;
};

export const parseActivityLocalDateTimeParts = (value: string): ActivityDateTimeParts | null => {
  const match = LOCAL_DATE_TIME_PATTERN.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map((part) => Number(part));
  if (!buildLocalDate(year, month, day, hour, minute)) return null;
  return { year, month, day, hour, minute };
};

/** Parses `YYYY-MM-DDTHH:mm` as a local `Date`, or returns `null`. */
export const parseActivityLocalDateTime = (value: string): Date | null => {
  const parts = parseActivityLocalDateTimeParts(value);
  if (!parts) return null;
  return buildLocalDate(parts.year, parts.month, parts.day, parts.hour, parts.minute);
};

/** Formats the local components of a `Date` as `YYYY-MM-DDTHH:mm`. */
export const formatActivityLocalDateTime = (date: Date): string => {
  if (Number.isNaN(date.getTime())) return "";
  return `${formatActivityLocalDateKey(date)}T${padTwo(date.getHours())}:${padTwo(
    date.getMinutes(),
  )}`;
};

/** Formats the local calendar day of a `Date` as `YYYY-MM-DD`. */
export const formatActivityLocalDateKey = (date: Date): string => {
  if (Number.isNaN(date.getTime())) return "";
  return `${padYear(date.getFullYear())}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
};

/** Parses `YYYY-MM-DD` into a local midnight `Date`, or returns `null`. */
export const parseActivityLocalDateKey = (value: string): Date | null => {
  const match = LOCAL_DATE_PATTERN.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map((part) => Number(part));
  return buildLocalDate(year, month, day, 0, 0);
};

export const composeActivityLocalDateTime = (
  dateKey: string,
  hour: number,
  minute: number,
): string | null => {
  const date = parseActivityLocalDateKey(dateKey);
  if (!date) return null;
  const candidate = `${dateKey}T${padTwo(hour)}:${padTwo(minute)}`;
  return parseActivityLocalDateTime(candidate) ? candidate : null;
};

/** Local `YYYY-MM-DDTHH:mm` -> timezone-aware ISO instant, or `null` if invalid. */
export const toActivityDateTimeIso = (value: string): string | null => {
  const date = parseActivityLocalDateTime(value);
  return date ? date.toISOString() : null;
};
