import type { Range } from "../searchFilters";
import type { TimeUnit } from "./queryTree";

const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Moves a day by months; the 31st becomes the last day of a shorter month. */
function addMonths(day: Date, months: number): Date {
  const first = Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + months, 1);
  const next = new Date(first);
  const lastDay = new Date(
    Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
  ).getUTCDate();
  next.setUTCDate(Math.min(day.getUTCDate(), lastDay));
  return next;
}

function addDays(day: Date, days: number): Date {
  const next = new Date(day);
  next.setUTCDate(day.getUTCDate() + days);
  return next;
}

/** The day before (-1) or after (1). */
export const nextDay = (day: string, step: 1 | -1) =>
  toDay(addDays(new Date(`${day}T00:00:00Z`), step));

/** From so many units ago until today, both included. */
export function lastDays(
  today: string,
  count: number,
  unit: TimeUnit,
): Range<string> {
  const day = new Date(`${today}T00:00:00Z`);
  const from = {
    day: () => addDays(day, -count),
    week: () => addDays(day, -7 * count),
    month: () => addMonths(day, -count),
    year: () => addMonths(day, -12 * count),
  }[unit]();
  return { from: toDay(from), to: today };
}

/** The whole day, week (from Monday), month, or year that today is in. */
export function currentDays(today: string, unit: TimeUnit): Range<string> {
  const day = new Date(`${today}T00:00:00Z`);
  switch (unit) {
    case "day":
      return { from: today, to: today };
    case "week": {
      const monday = addDays(day, -((day.getUTCDay() + 6) % 7));
      return { from: toDay(monday), to: toDay(addDays(monday, 6)) };
    }
    case "month": {
      const first = `${today.slice(0, 8)}01`;
      const next = addMonths(new Date(`${first}T00:00:00Z`), 1);
      return { from: first, to: toDay(addDays(next, -1)) };
    }
    case "year": {
      const year = today.slice(0, 4);
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    }
  }
}
