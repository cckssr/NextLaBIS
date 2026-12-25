// Various date and time utility functions

/**
 * Formats a date to a relative time string (e.g., "2 days ago").
 *
 * @param date - The date to format.
 * @returns A string representing the relative time.
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffInMs = date.getTime() - now.getTime();
  const diffInDays = Math.round(diffInMs / (1000 * 60 * 60 * 24));
  const diffInHours = Math.round(diffInMs / (1000 * 60 * 60));

  if (Math.abs(diffInDays) < 1) {
    return `${Math.floor(Math.abs(diffInHours))} hours ago`;
  }
  return `${Math.floor(Math.abs(diffInDays))} days ago`;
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
