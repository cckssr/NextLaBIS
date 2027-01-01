// Various date and time utility functions

import { formatCount } from "./pluralize";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * How long ago a point in time was, e.g. "1 hour ago" or "2 days ago", in
 * full units: 47 hours are "1 day ago". Less than a minute is "just now", and
 * so is a time in the future, which only a wrong clock can cause.
 *
 * @param now - Point in time to compare with, by default the current time.
 */
export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const elapsed = now.getTime() - date.getTime();
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) {
    return `${formatCount(Math.floor(elapsed / MINUTE), "minute")} ago`;
  }
  if (elapsed < DAY) {
    return `${formatCount(Math.floor(elapsed / HOUR), "hour")} ago`;
  }
  return `${formatCount(Math.floor(elapsed / DAY), "day")} ago`;
}

/**
 * The day of a point in time where the user is, e.g. "Dec 10, 2024" (en-US)
 * or "10.12.2024" (de-DE). For tables, where the time would only add noise.
 */
export function formatDay(
  date: Date,
  locale: string,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone,
  }).format(date);
}
