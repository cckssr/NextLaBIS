import { describe, expect, it } from "vitest";

import {
  formatTimestamp,
  formatTimestampForDisplay,
  parseTimestampText,
  timestampDatePart,
  withDatePart,
} from "./dateTime";

const BERLIN = "Europe/Berlin";
const typed = (text: string, timeZone = BERLIN) => {
  const result = parseTimestampText(text, timeZone);
  return result.ok ? result.value : result.error;
};

describe("a typed timestamp without offset", () => {
  it.each([
    ["winter", "2026-01-15 14:30", BERLIN, "2026-01-15T13:30:00+00:00"],
    ["summer", "2026-07-15 14:30", BERLIN, "2026-07-15T12:30:00+00:00"],
    [
      "west of UTC",
      "2026-07-15 14:30",
      "America/New_York",
      "2026-07-15T18:30:00+00:00",
    ],
    [
      "half-hour zone",
      "2026-07-15 14:30",
      "Asia/Kolkata",
      "2026-07-15T09:00:00+00:00",
    ],
    ["UTC", "2026-07-15 14:30", "UTC", "2026-07-15T14:30:00+00:00"],
    ["year 1", "0001-01-01 00:00", "UTC", "0001-01-01T00:00:00+00:00"],
  ])("%s", (_name, text, timeZone, expected) => {
    expect(typed(text, timeZone)).toBe(expected);
  });

  it("is exact around the change to summer time", () => {
    expect(typed("2026-03-29 01:59")).toBe("2026-03-29T00:59:00+00:00");
    expect(typed("2026-03-29 03:00")).toBe("2026-03-29T01:00:00+00:00");
  });

  it("moves a skipped time forward", () => {
    const value = typed("2026-03-29 02:30");
    expect(formatTimestamp(value!, BERLIN)).toBe("2026-03-29 03:30 +02:00");
  });

  it("takes the first of two equal times", () => {
    expect(typed("2026-10-25 02:30")).toBe("2026-10-25T00:30:00+00:00");
    expect(typed("2026-10-25 03:00")).toBe("2026-10-25T02:00:00+00:00");
  });
});

describe("showing a timestamp in a time zone", () => {
  it("converts, also across midnight", () => {
    const stored = "2026-09-29T22:00:00+00:00";
    expect(formatTimestamp(stored, BERLIN)).toBe("2026-09-30 00:00 +02:00");
    expect(timestampDatePart(stored, BERLIN)).toBe("2026-09-30");
    expect(formatTimestampForDisplay(stored, "de-DE", BERLIN)).toBe(
      "30.09.2026, 00:00 +02:00",
    );
  });

  it("keeps the instant when the shown text is parsed again", () => {
    // Hourly through a year, so both clock changes are covered. The offset
    // in the text tells the two 02:30 of October apart.
    for (const zone of [BERLIN, "America/New_York", "Asia/Kolkata"]) {
      const start = Date.UTC(2026, 0, 1, 0, 30);
      for (let hour = 0; hour < 366 * 24; hour += 1) {
        const instant = start + hour * 3_600_000;
        const stored = new Date(instant).toISOString().slice(0, 19) + "+00:00";
        const again = typed(formatTimestamp(stored, zone), zone);
        // Asserting only on a mismatch keeps 26,000 checks fast.
        if (again !== stored) expect(again).toBe(stored);
      }
    }
  });

  it("keeps the instant in old local times with seconds in the offset", () => {
    const stored = "1850-06-01T12:00:00+00:00";
    expect(typed(formatTimestamp(stored, BERLIN))).toBe(stored);
  });

  it("does not leave the four-digit years", () => {
    const stored = "9999-12-31T23:30:00+00:00";
    expect(formatTimestamp(stored, BERLIN)).toBe("9999-12-31 23:30 +00:00");
  });
});

describe("withDatePart", () => {
  it("keeps the time of day across daylight saving time", () => {
    expect(
      withDatePart("2026-01-15T13:05:00+00:00", "2026-07-15", BERLIN),
    ).toBe("2026-07-15T12:05:00+00:00");
  });

  it("starts an unset value at midnight", () => {
    expect(withDatePart(null, "2026-07-15", BERLIN)).toBe(
      "2026-07-14T22:00:00+00:00",
    );
  });
});
