import { describe, expect, it } from "vitest";

import { currentDays, lastDays, nextDay } from "./relativeDays";

describe("days relative to today", () => {
  it.each([
    ["2026-03-31", 1, "month", "2026-02-28"],
    ["2024-03-31", 1, "month", "2024-02-29"],
    ["2026-01-15", 2, "month", "2025-11-15"],
    ["2024-02-29", 1, "year", "2023-02-28"],
    ["2026-03-01", 7, "day", "2026-02-22"],
    ["2026-01-01", 2, "week", "2025-12-18"],
  ] as const)("%s, the last %i %s: from %s", (today, count, unit, from) => {
    expect(lastDays(today, count, unit)).toEqual({ from, to: today });
  });

  it.each([
    ["2026-03-01", "day", "2026-03-01", "2026-03-01"],
    // A Sunday, a Monday, and a week in two years
    ["2026-03-01", "week", "2026-02-23", "2026-03-01"],
    ["2026-03-02", "week", "2026-03-02", "2026-03-08"],
    ["2026-01-01", "week", "2025-12-29", "2026-01-04"],
    ["2024-02-10", "month", "2024-02-01", "2024-02-29"],
    ["2026-12-31", "month", "2026-12-01", "2026-12-31"],
    ["2026-12-31", "year", "2026-01-01", "2026-12-31"],
  ] as const)("%s, this %s: %s to %s", (today, unit, from, to) => {
    expect(currentDays(today, unit)).toEqual({ from, to });
  });

  it("names the days next to one", () => {
    expect(nextDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(nextDay("2025-12-31", 1)).toBe("2026-01-01");
  });
});
