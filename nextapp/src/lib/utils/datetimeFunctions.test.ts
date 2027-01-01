import { describe, expect, it } from "vitest";

import { formatRelativeTime } from "./datetimeFunctions";

const NOW = new Date("2026-03-01T12:00:00Z");
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatRelativeTime", () => {
  it.each([
    ["now", 0, "just now"],
    ["below a minute", 59 * SECOND, "just now"],
    ["a minute", MINUTE, "1 minute ago"],
    ["below an hour", HOUR - SECOND, "59 minutes ago"],
    ["an hour", HOUR, "1 hour ago"],
    ["more than half a day", 13 * HOUR, "13 hours ago"],
    ["below a day", DAY - SECOND, "23 hours ago"],
    ["a day", DAY, "1 day ago"],
    ["below two days", 2 * DAY - SECOND, "1 day ago"],
    ["many days", 76 * DAY, "76 days ago"],
    ["the future, from a wrong clock", -2 * HOUR, "just now"],
  ])("%s", (_, elapsed, expected) => {
    expect(formatRelativeTime(new Date(NOW.getTime() - elapsed), NOW)).toBe(
      expected,
    );
  });
});
