import type { KpiCadence } from "../api/kpi-workspace.api";

const pad = (value: number) => String(value).padStart(2, "0");

const isoWeekKey = (date: Date): string => {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const weekYear = target.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${weekYear}-W${pad(week)}`;
};

const mondayOfIsoWeek = (weekYear: number, week: number): Date => {
  const jan4 = new Date(Date.UTC(weekYear, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));
  week1Monday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  return week1Monday;
};

/**
 * Shifts a backend period key by whole business periods.
 * Weekly keys are ISO weeks (Monday-start), matching the backend.
 */
export const shiftKpiPeriod = (period: string, cadence: KpiCadence, amount: number): string => {
  if (cadence === "MONTHLY") {
    const [year, month] = period.split("-").map(Number);
    if (!year || !month) return period;
    const date = new Date(Date.UTC(year, month - 1 + amount, 1));
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
  }
  const match = /^(\d{4})-W(\d{2})$/.exec(period);
  if (!match) return period;
  const weekYear = Number(match[1]);
  const week = Number(match[2]);
  const monday = mondayOfIsoWeek(weekYear, week);
  monday.setUTCDate(monday.getUTCDate() + amount * 7);
  return isoWeekKey(monday);
};

export const formatKpiPeriodLabel = (period: string, cadence: KpiCadence): string => {
  if (cadence === "WEEKLY") {
    const match = /^(\d{4})-W(\d{2})$/.exec(period);
    return match ? `Week ${Number(match[2])}, ${match[1]}` : period;
  }
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return period;
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};
