/**
 * Generated test cases for the DATE and TIMESTAMP parsers, run by the
 * `ParsingMatrix` stories. Every case states the intended result
 * independently of the parser: dates are spelled out from (year, month, day),
 * so a parser change cannot silently change what the test expects.
 */
import {
  parseDateText,
  parseRawDate,
  parseRawTimestamp,
  parseTimestampText,
  serializeTimestamp,
} from "@/lib/properties/format/dateTime";

export interface ParsingCase {
  /** What the user types. */
  input: string;
  /** Canonical result, or the error kind. */
  expected: string | "format" | "invalid" | null;
}

type Ymd = [year: number, month: number, day: number];

const pad2 = (n: number) => String(n).padStart(2, "0");
const iso = ([y, m, d]: Ymd) =>
  `${String(y).padStart(4, "0")}-${pad2(m)}-${pad2(d)}`;

/** Dates that hit boundaries: leap day, month ends, century, year pivot. */
export const MATRIX_DATES: readonly Ymd[] = [
  [2026, 12, 30],
  [2027, 1, 15],
  [2024, 2, 29],
  [2000, 2, 29],
  [2026, 3, 5],
  [2026, 1, 31],
  [2026, 4, 30],
  [1999, 12, 31],
  [2000, 1, 1],
  [2069, 6, 7],
  [1970, 1, 1],
  [1985, 11, 23],
  [2026, 10, 13],
];

/** Day-first pads: day and month with or without a leading zero. */
function paddings(m: number, d: number): [string, string][] {
  const mm = [pad2(m), String(m)];
  const dd = [pad2(d), String(d)];
  const seen = new Set<string>();
  const out: [string, string][] = [];
  for (const mo of mm) {
    for (const da of dd) {
      const key = `${mo}|${da}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push([mo, da]);
      }
    }
  }
  return out;
}

/** All spellings of one date that the patterns must accept. */
export function spellingsOf([y, m, d]: Ymd): string[] {
  const out: string[] = [];
  const hasTwoDigitYear = y >= 1970 && y <= 2069;
  const yy = pad2(y % 100);
  for (const sep of ["-", ".", "/"]) {
    for (const [mo, da] of paddings(m, d)) {
      out.push(`${y}${sep}${mo}${sep}${da}`);
      out.push(`${da}${sep}${mo}${sep}${y}`);
      if (hasTwoDigitYear) out.push(`${da}${sep}${mo}${sep}${yy}`);
    }
  }
  out.push(`${y}${pad2(m)}${pad2(d)}`);
  out.push(`${pad2(d)}${pad2(m)}${y}`);
  if (hasTwoDigitYear) out.push(`${pad2(d)}${pad2(m)}${yy}`);
  return out;
}

/** Valid date spellings, plus the same with surrounding whitespace. */
export function dateParsingCases(): ParsingCase[] {
  const cases: ParsingCase[] = [
    { input: "", expected: null },
    { input: "   ", expected: null },
  ];
  for (const date of MATRIX_DATES) {
    for (const input of spellingsOf(date)) {
      cases.push({ input, expected: iso(date) });
      cases.push({ input: `  ${input}\t`, expected: iso(date) });
    }
  }
  return cases;
}

/**
 * Spellings that are valid for a pattern but also valid for an earlier one;
 * the order of `DATE_INPUT_PATTERNS` decides, written out here on purpose.
 */
export const ORDER_CASES: ParsingCase[] = [
  // two-digit year pivot: 69 → 2069, 70 → 1970
  { input: "1.1.69", expected: "2069-01-01" },
  { input: "1.1.70", expected: "1970-01-01" },
  { input: "1.1.00", expected: "2000-01-01" },
  { input: "31.12.99", expected: "1999-12-31" },
  // YYYYMMDD before DDMMYYYY when both are real dates
  { input: "20121011", expected: "2012-10-11" },
  { input: "11102012", expected: "2012-10-11" },
  // 6 digits are DDMMYY, never YYMMDD
  { input: "121110", expected: "2010-11-12" },
  // day first, never month first: 03/05/2026 is 3 May
  { input: "03/05/2026", expected: "2026-05-03" },
  { input: "3.5.2026", expected: "2026-05-03" },
];

/** Inputs that must be rejected, with the kind of error. */
export const INVALID_DATE_CASES: ParsingCase[] = [
  // a day that does not exist
  { input: "2026-02-30", expected: "invalid" },
  { input: "30.02.2026", expected: "invalid" },
  { input: "31.04.2026", expected: "invalid" },
  { input: "2026-04-31", expected: "invalid" },
  { input: "29.02.2025", expected: "invalid" },
  { input: "29.02.1900", expected: "invalid" },
  { input: "2026-13-01", expected: "invalid" },
  { input: "2026-00-10", expected: "invalid" },
  { input: "2026-10-00", expected: "invalid" },
  { input: "00.01.2026", expected: "invalid" },
  { input: "32.01.2026", expected: "invalid" },
  { input: "20261301", expected: "invalid" },
  { input: "31022026", expected: "invalid" },
  { input: "0000-01-01", expected: "invalid" },
  // US order: month 31 does not exist
  { input: "12/31/2026", expected: "invalid" },
  { input: "03/15/2026", expected: "invalid" },
  { input: "3-15-26", expected: "invalid" },
  { input: "123126", expected: "invalid" },
  // not a date at all
  { input: "abc", expected: "format" },
  { input: "2026", expected: "format" },
  { input: "12.2026", expected: "format" },
  { input: "2026-02", expected: "format" },
  { input: "1.2.3.4", expected: "format" },
  { input: "2026-02-12-01", expected: "format" },
  { input: "15.3-2026", expected: "format" },
  { input: "15 3 2026", expected: "format" },
  { input: "15.3.2", expected: "format" },
  { input: "15.3.20266", expected: "format" },
  { input: "202612301", expected: "format" },
  { input: "1234567", expected: "format" },
  { input: "12345", expected: "format" },
  { input: "2026-02-12x", expected: "format" },
  { input: "next Friday", expected: "format" },
  { input: "-2026-02-12", expected: "format" },
  { input: "٢٠٢٦-٠٢-١٢", expected: "format" },
];

/** Time spellings: input text and the canonical `HH:mm:ss` it means. */
export const TIME_CASES: [string, string][] = [
  ["", "00:00:00"],
  ["0:00", "00:00:00"],
  ["00:00", "00:00:00"],
  ["8:05", "08:05:00"],
  ["14:30", "14:30:00"],
  ["14:30:15", "14:30:15"],
  ["14:30:15.123", "14:30:15"],
  ["23:59:59", "23:59:59"],
];

/** Offset spellings: input text and canonical `±HH:mm` (`undefined`: none typed). */
export const OFFSET_CASES: [string, string | undefined][] = [
  ["", undefined],
  ["Z", "+00:00"],
  ["z", "+00:00"],
  ["+02", "+02:00"],
  ["+0200", "+02:00"],
  ["+02:00", "+02:00"],
  ["-05:00", "-05:00"],
  ["-0530", "-05:30"],
  ["+14:00", "+14:00"],
  ["+00:00", "+00:00"],
];

/** The zone of a time typed without offset, and its offset (winter dates). */
export const DISPLAY_TIME_ZONE = "Europe/Berlin";
export const DISPLAY_OFFSET = "+01:00";

/** A few date spellings are enough to cross with times and offsets. */
const TIMESTAMP_DATE_SPELLINGS: [string, string][] = [
  ["2026-12-30", "2026-12-30"],
  ["30.12.2026", "2026-12-30"],
  ["20261230", "2026-12-30"],
  ["30-12-26", "2026-12-30"],
  ["5.3.2026", "2026-03-05"],
  ["2024/2/29", "2024-02-29"],
];

/** The canonical form: the same instant in UTC. */
const inUtc = (iso: string) =>
  new Date(iso).toISOString().replace(".000Z", "+00:00");

export interface TimestampCase {
  input: string;
  expected: string;
}

/** Every date spelling × time × offset, with a space or `T` before the time. */
export function timestampParsingCases(): TimestampCase[] {
  const cases: TimestampCase[] = [];
  for (const [dateText, date] of TIMESTAMP_DATE_SPELLINGS) {
    for (const [timeText, time] of TIME_CASES) {
      for (const [offsetText, offset] of OFFSET_CASES) {
        // a time-less input has no time to hang an offset on
        if (timeText === "" && offsetText !== "") continue;
        const expected = inUtc(`${date}T${time}${offset ?? DISPLAY_OFFSET}`);
        const rest = [timeText, offsetText].filter(Boolean);
        const separators =
          timeText === ""
            ? [""]
            : [
                " ",
                dateText.includes("-") && /^\d{4}-/.test(dateText) ? "T" : " ",
              ];
        for (const sep of separators) {
          const withSpace = rest.join(" ");
          const noSpace = rest.join("");
          cases.push({
            input: `${dateText}${sep}${withSpace}`.trimEnd(),
            expected,
          });
          if (offsetText !== "") {
            cases.push({ input: `${dateText}${sep}${noSpace}`, expected });
          }
        }
      }
    }
  }
  return cases;
}

/** Timestamp inputs that must be rejected, with the error kind. */
export const INVALID_TIMESTAMP_CASES: ParsingCase[] = [
  { input: "2026-12-30 24:00", expected: "invalidTime" },
  { input: "2026-12-30 12:60", expected: "invalidTime" },
  { input: "2026-12-30 12:30:60", expected: "invalidTime" },
  { input: "2026-12-30 25:00", expected: "invalidTime" },
  { input: "2026-02-30 12:00", expected: "invalidDate" },
  { input: "30.02.2026 12:00", expected: "invalidDate" },
  { input: "2026-12-30 12:00 +15:00", expected: "invalidOffset" },
  { input: "2026-12-30 12:00 +02:60", expected: "invalidOffset" },
  { input: "2026-12-30 14", expected: "format" },
  { input: "2026-12-30 14:3", expected: "format" },
  { input: "2026-12-30 14.30", expected: "format" },
  { input: "2026-12-30 14:30 CET", expected: "format" },
  { input: "2026-12-30 14:30 +2:00", expected: "format" },
  { input: "14:30", expected: "format" },
  { input: "abc 14:30", expected: "format" },
  { input: "12/31/2026 14:30", expected: "invalidDate" },
];

/** Raw values the codecs must read, with the canonical result. */
export const RAW_DATE_CASES: [unknown, string | null][] = [
  ["2026-02-12", "2026-02-12"],
  [" 2026-02-12 ", "2026-02-12"],
  ["", null],
  [null, null],
  [1770854400000, "2026-02-12"],
  [0, "1970-01-01"],
];

/** Raw values a DATE codec must refuse (patterns are for people, not the API). */
export const RAW_DATE_REJECTED: unknown[] = [
  "12.02.2026",
  "20260212",
  "2026-2-12",
  "2026-02-30",
  "yesterday",
  true,
  Number.NaN,
  8.64e15 + 1,
];

export const RAW_TIMESTAMP_CASES: [unknown, string | null][] = [
  ["2026-09-30 00:00:00 +0200", "2026-09-29T22:00:00+00:00"],
  ["2026-09-30 00:00:00 +02:00", "2026-09-29T22:00:00+00:00"],
  ["2026-09-30T00:00:00+02:00", "2026-09-29T22:00:00+00:00"],
  ["2026-12-31 23:59:59 -0500", "2027-01-01T04:59:59+00:00"],
  ["2026-09-30 08:15", "2026-09-30T08:15:00+00:00"],
  ["2026-09-30", "2026-09-30T00:00:00+00:00"],
  ["2026-09-30T08:15:00Z", "2026-09-30T08:15:00+00:00"],
  ["", null],
  [null, null],
  [1790719200000, "2026-09-29T22:00:00+00:00"],
  [0, "1970-01-01T00:00:00+00:00"],
];

export const RAW_TIMESTAMP_REJECTED: unknown[] = [
  "next Friday",
  "30.09.2026 10:00",
  "2026-09-30 25:00:00 +0200",
  "2026-02-30 10:00:00 +0200",
  false,
  Number.NaN,
];

/** Runs the DATE cases; returns one line per failure (empty = all pass). */
export function runDateCases(): string[] {
  const failures: string[] = [];
  for (const { input, expected } of [
    ...dateParsingCases(),
    ...ORDER_CASES,
    ...INVALID_DATE_CASES,
  ]) {
    const result = parseDateText(input);
    const actual = result.ok
      ? result.value
      : /does not exist/.test(result.error)
        ? "invalid"
        : "format";
    if (actual !== expected) {
      failures.push(
        `parseDateText(${JSON.stringify(input)}): expected ${expected}, got ${actual}`,
      );
    }
  }
  for (const [raw, expected] of RAW_DATE_CASES) {
    const result = parseRawDate(raw as never);
    if (!result.ok || result.value !== expected) {
      failures.push(`parseRawDate(${String(raw)}): expected ${expected}`);
    }
  }
  for (const raw of RAW_DATE_REJECTED) {
    if (parseRawDate(raw as never).ok)
      failures.push(`parseRawDate(${String(raw)}) must fail`);
  }
  return failures;
}

/** Runs the TIMESTAMP cases; returns one line per failure. */
export function runTimestampCases(): string[] {
  const failures: string[] = [];
  for (const { input, expected } of timestampParsingCases()) {
    const result = parseTimestampText(input, DISPLAY_TIME_ZONE);
    if (!result.ok || result.value !== expected) {
      failures.push(
        `parseTimestampText(${JSON.stringify(input)}): expected ${expected}, got ${
          result.ok ? result.value : result.error
        }`,
      );
    }
  }
  const kinds: Record<string, RegExp> = {
    invalidTime: /time does not exist/,
    invalidDate: /date does not exist/,
    invalidOffset: /time zone/,
    format: /Enter date and time/,
  };
  for (const { input, expected } of INVALID_TIMESTAMP_CASES) {
    const result = parseTimestampText(input, DISPLAY_TIME_ZONE);
    if (result.ok || !kinds[expected as string].test(result.error)) {
      failures.push(
        `parseTimestampText(${JSON.stringify(input)}): expected ${expected} error`,
      );
    }
  }
  for (const [raw, expected] of RAW_TIMESTAMP_CASES) {
    const result = parseRawTimestamp(raw as never);
    if (!result.ok || result.value !== expected) {
      failures.push(`parseRawTimestamp(${String(raw)}): expected ${expected}`);
    }
  }
  for (const raw of RAW_TIMESTAMP_REJECTED) {
    if (parseRawTimestamp(raw as never).ok) {
      failures.push(`parseRawTimestamp(${String(raw)}) must fail`);
    }
  }
  // serialize then parse returns the same value
  for (const { expected } of timestampParsingCases()) {
    const back = parseRawTimestamp(serializeTimestamp(expected));
    if (!back.ok || back.value !== expected) {
      failures.push(
        `round trip of ${expected} gave ${back.ok ? back.value : back.error}`,
      );
    }
  }
  return failures;
}
