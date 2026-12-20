import type { ActivityRecord } from "../types/activity.types";
import { parseActivityLocalDateTime } from "./activity-datetime";

export const formatActivityCode = (value: string): string =>
  value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");

export const getActivityActorName = (activity: ActivityRecord): string =>
  activity.actor?.name ?? "System";

const ACTIVITY_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const ACTIVITY_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const ACTIVITY_GROUP_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const ACTIVITY_FILTER_DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const ACTIVITY_FILTER_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const parseActivityDate = (value: string): Date | null => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatActivityDate = (value: string): string => {
  const date = parseActivityDate(value);
  return date ? ACTIVITY_DATE_FORMATTER.format(date) : "Unavailable";
};

export const formatActivityTime = (value: string): string => {
  const date = parseActivityDate(value);
  if (!date) return "—";
  return ACTIVITY_TIME_FORMATTER.format(date).replace(/[\u00a0\u202f]/g, " ");
};

export const getActivityDateKey = (value: string): string => {
  const date = parseActivityDate(value);
  if (!date) return "unknown";
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

export const formatActivityGroupDate = (key: string): string => {
  if (key === "unknown") return "Unknown date";
  const [year, month, day] = key.split("-").map((part) => Number.parseInt(part, 10));
  if (!year || !month || !day) return key;
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return key;
  return ACTIVITY_GROUP_DATE_FORMATTER.format(date);
};

export const formatActivityFilterDateTime = (value: string): string => {
  if (!value) return "";
  const date = parseActivityLocalDateTime(value);
  if (!date) return value;
  return ACTIVITY_FILTER_DATE_TIME_FORMATTER.format(date);
};

export const formatActivityFilterDate = (value: string): string => {
  if (!value) return "";
  const date = parseActivityLocalDateTime(value);
  if (!date) return value;
  return ACTIVITY_FILTER_DATE_FORMATTER.format(date);
};

export const getActivityInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
};
