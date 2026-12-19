/**
 * Parsing and formatting of DATE and TIMESTAMP values. Decisions are logged
 * in the Storybook page "Properties/Introduction", section DATE and
 * TIMESTAMP (src/components/properties/PropertySystem.mdx).
 *
 * Typed values are strings, not `Date` objects: a `Date` is an instant in the
 * browser's zone and would lose both the calendar date of a `DATE` (a day
 * shifts when the zone changes) and the stored offset of a `TIMESTAMP`.
 *
 * - `DATE`: `"YYYY-MM-DD"`.
 * - `TIMESTAMP`: `"YYYY-MM-DDTHH:mm:ss±HH:mm"` (ISO 8601, always with seconds
 *   and offset), so equal instants in different offsets stay distinguishable.
 */
import type { PropertyParseResult, RawPropertyValue } from "./model";
import { normalizeRawValue } from "./rawPropertyValue";
import { DEFAULT_DISPLAY_LOCALE } from "./displayLocale";

export const DATE_ERRORS = {
  format: "Enter a date, e.g. 2026-02-12, 12.02.2026 or 20260212",
  invalid: "This date does not exist",
} as const;

export const TIMESTAMP_ERRORS = {
  format: "Enter date and time, e.g. 2026-09-30 14:30",
  invalidDate: DATE_ERRORS.invalid,
  invalidTime: "This time does not exist",
  invalidOffset: "Write the time zone as +02:00, -05:00 or Z",
} as const;

/** Strict ISO date: the only form openBIS stores and the codecs accept. */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Two-digit years: 00-69 mean 2000-2069, 70-99 mean 1970-1999. */
const TWO_DIGIT_YEAR_PIVOT = 70;

type YearMonthDay = [year: number, month: number, day: number];

interface DatePattern {
  /** For the docs and error messages. */
  name: string;
  regex: RegExp;
  read(match: RegExpExecArray): YearMonthDay;
}

const toYear2 = (text: string) => {
  const yy = Number(text);
  return yy < TWO_DIGIT_YEAR_PIVOT ? 2000 + yy : 1900 + yy;
};

/**
 * Spellings accepted when a user types or pastes a date, tried in order; the
 * first one that matches and is a real calendar day wins. Only ISO
 * (year first) and German/European (day first) order, never month first.
 * Separators `-`, `.` or `/` (the same one twice); day and month may have one
 * digit. All-digit forms: YYYYMMDD is tried before DDMMYYYY, so `20261230` is
 * 30 Dec 2026 and `15012027` (not a valid YYYYMMDD) is 15 Jan 2027.
 */
export const DATE_INPUT_PATTERNS: readonly DatePattern[] = [
  {
    name: "YYYY-MM-DD",
    regex: /^(\d{4})([-./])(\d{1,2})\2(\d{1,2})$/,
    read: (m) => [Number(m[1]), Number(m[3]), Number(m[4])],
  },
  {
    name: "DD.MM.YYYY",
    regex: /^(\d{1,2})([-./])(\d{1,2})\2(\d{4})$/,
    read: (m) => [Number(m[4]), Number(m[3]), Number(m[1])],
  },
  {
    name: "DD.MM.YY",
    regex: /^(\d{1,2})([-./])(\d{1,2})\2(\d{2})$/,
    read: (m) => [toYear2(m[4]), Number(m[3]), Number(m[1])],
  },
  {
    name: "YYYYMMDD",
    regex: /^(\d{4})(\d{2})(\d{2})$/,
    read: (m) => [Number(m[1]), Number(m[2]), Number(m[3])],
  },
  {
    name: "DDMMYYYY",
    regex: /^(\d{2})(\d{2})(\d{4})$/,
    read: (m) => [Number(m[3]), Number(m[2]), Number(m[1])],
  },
  {
    name: "DDMMYY",
    regex: /^(\d{2})(\d{2})(\d{2})$/,
    read: (m) => [toYear2(m[3]), Number(m[2]), Number(m[1])],
  },
];
const TIME_AND_OFFSET =
  /^(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i;
const CANONICAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CANONICAL_TIMESTAMP =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

function isRealDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** `"+02:00"` for an offset in minutes east of UTC. */
export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** Offset of the browser's zone at a wall-clock time, e.g. `"+02:00"`. */
export function localOffsetAt(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  const date = new Date(year, month - 1, day, hour, minute);
  return formatOffset(-date.getTimezoneOffset());
}

/** `"Z"`, `"+02"`, `"+0200"` or `"+02:00"` → `"+02:00"`, or `null`. */
function normalizeOffset(text: string): string | null {
  if (text.toUpperCase() === "Z") return "+00:00";
  const match = /^([+-])(\d{2}):?(\d{2})?$/.exec(text);
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3] ?? "0");
  if (hours > 14 || minutes > 59) return null;
  return `${match[1]}${pad(hours)}:${pad(minutes)}`;
}

/** Reads a typed date with `DATE_INPUT_PATTERNS`; canonical or an error key. */
function parseDatePart(
  text: string,
):
  | { date: string; year: number; month: number; day: number }
  | "format"
  | "invalid" {
  let matched = false;
  for (const pattern of DATE_INPUT_PATTERNS) {
    const match = pattern.regex.exec(text);
    if (!match) continue;
    matched = true;
    const [year, month, day] = pattern.read(match);
    if (year >= 1 && isRealDate(year, month, day)) {
      return {
        date: `${pad(year, 4)}-${pad(month)}-${pad(day)}`,
        year,
        month,
        day,
      };
    }
  }
  return matched ? "invalid" : "format";
}

/** Parses what a user typed or pasted into a DATE value. */
export function parseDateText(text: string): PropertyParseResult<string> {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: true, value: null };
  const part = parseDatePart(trimmed);
  if (part === "format") return { ok: false, error: DATE_ERRORS.format };
  if (part === "invalid") return { ok: false, error: DATE_ERRORS.invalid };
  return { ok: true, value: part.date };
}

/**
 * Parses what a user typed or pasted into a TIMESTAMP value. Date as
 * `2026-09-30` or `30.09.2026`, optional time `14:30` or `14:30:15` (midnight
 * if omitted), optional offset (`+02:00`, `+0200`, `+02`, `Z`). Without an
 * offset, `fallbackOffset` applies, or else the browser's zone at that time.
 */
export function parseTimestampText(
  text: string,
  fallbackOffset?: string,
): PropertyParseResult<string> {
  const trimmed = text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(\d)T(?=\d)/, "$1 ");
  if (trimmed === "") return { ok: true, value: null };

  const space = trimmed.indexOf(" ");
  const datePart = space === -1 ? trimmed : trimmed.slice(0, space);
  const rest = space === -1 ? "" : trimmed.slice(space + 1);

  const date = parseDatePart(datePart);
  if (date === "format") return { ok: false, error: TIMESTAMP_ERRORS.format };
  if (date === "invalid")
    return { ok: false, error: TIMESTAMP_ERRORS.invalidDate };

  let hour = 0,
    minute = 0,
    second = 0;
  let offset: string | null = null;
  if (rest !== "") {
    const match = TIME_AND_OFFSET.exec(rest);
    if (!match) return { ok: false, error: TIMESTAMP_ERRORS.format };
    [hour, minute, second] = [
      Number(match[1]),
      Number(match[2]),
      Number(match[3] ?? "0"),
    ];
    if (hour > 23 || minute > 59 || second > 59) {
      return { ok: false, error: TIMESTAMP_ERRORS.invalidTime };
    }
    if (match[4]) {
      offset = normalizeOffset(match[4]);
      if (!offset) return { ok: false, error: TIMESTAMP_ERRORS.invalidOffset };
    }
  }
  offset ??=
    fallbackOffset ??
    localOffsetAt(date.year, date.month, date.day, hour, minute);
  return {
    ok: true,
    value: `${date.date}T${pad(hour)}:${pad(minute)}:${pad(second)}${offset}`,
  };
}

/** Epoch ms → date in UTC (a raw number carries no zone). */
function epochToUtcParts(ms: number) {
  const d = new Date(ms);
  return {
    date: `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
  };
}

/** DATE: raw string (`2026-02-12`) or epoch ms (read in UTC) → `"YYYY-MM-DD"`. */
export function parseRawDate(
  raw: RawPropertyValue | undefined,
): PropertyParseResult<string> {
  const value = normalizeRawValue(raw);
  if (value === null) return { ok: true, value: null };
  const error = `Stored value "${String(value)}" is not a date`;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || Number.isNaN(new Date(value).getTime())) {
      return { ok: false, error };
    }
    return { ok: true, value: epochToUtcParts(value).date };
  }
  if (typeof value !== "string") return { ok: false, error };
  const part = parseDatePart(value.trim());
  // Stored values are ISO; dotted dates are for people, not for the API.
  if (typeof part === "string" || !ISO_DATE.test(value.trim())) {
    return { ok: false, error };
  }
  return { ok: true, value: part.date };
}

/**
 * TIMESTAMP: raw string (`2026-09-30 00:00:00 +0200`, also ISO with `T`,
 * without seconds or without offset = UTC) or epoch ms (shown in UTC, it has
 * no zone) → canonical timestamp.
 */
export function parseRawTimestamp(
  raw: RawPropertyValue | undefined,
): PropertyParseResult<string> {
  const value = normalizeRawValue(raw);
  if (value === null) return { ok: true, value: null };
  const error = `Stored value "${String(value)}" is not a timestamp`;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || Number.isNaN(new Date(value).getTime())) {
      return { ok: false, error };
    }
    const { date, time } = epochToUtcParts(value);
    return { ok: true, value: `${date}T${time}+00:00` };
  }
  if (typeof value !== "string" || !ISO_DATE.test(value.trim().slice(0, 10))) {
    return { ok: false, error };
  }
  const result = parseTimestampText(value, "+00:00");
  return result.ok ? result : { ok: false, error };
}

/** `"YYYY-MM-DD"` as stored by openBIS. */
export function serializeDate(value: string | null): RawPropertyValue {
  return value;
}

/** `"2026-09-30T00:00:00+02:00"` → `"2026-09-30 00:00:00 +0200"`. */
export function serializeTimestamp(value: string | null): RawPropertyValue {
  if (value === null) return null;
  return value.replace("T", " ").replace(/([+-]\d{2}):(\d{2})$/, " $1$2");
}

/** Date part of a canonical timestamp, or `null`. */
export function timestampDatePart(value: string | null): string | null {
  return value === null ? null : value.slice(0, 10);
}

/** Offset of a canonical timestamp, e.g. `"+02:00"`, or `undefined`. */
export function timestampOffset(value: string | null): string | undefined {
  return value === null ? undefined : value.slice(-6);
}

/**
 * Replaces the date of a timestamp (calendar pick). Keeps time and offset;
 * for an unset value: midnight in the browser's zone.
 */
export function withDatePart(value: string | null, date: string): string {
  if (value !== null) return `${date}${value.slice(10)}`;
  const [year, month, day] = date.split("-").map(Number);
  return `${date}T00:00:00${localOffsetAt(year, month, day, 0, 0)}`;
}

/** Timestamp as shown in the input: `2026-09-30 14:30 +02:00`. */
export function formatTimestamp(value: string): string {
  const time = value.slice(11, 19);
  const shortTime = time.endsWith(":00") ? time.slice(0, 5) : time;
  return `${value.slice(0, 10)} ${shortTime} ${value.slice(19)}`;
}

/**
 * DATE as shown in view mode, in the display locale: "Feb 12, 2026" (en-US),
 * "12.02.2026" (de-DE). Formatted in UTC, so the day never shifts.
 */
export function formatDateForDisplay(
  value: string,
  locale: string = DEFAULT_DISPLAY_LOCALE,
): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(Date.UTC(year, month - 1, day));
}

/**
 * TIMESTAMP as shown in view mode: the stored wall time in the display
 * locale, followed by the stored offset, never converted (decision 4):
 * "Sep 30, 2026, 2:30 PM +02:00" (en-US), "30.09.2026, 14:30 +02:00"
 * (de-DE). Seconds show only when not zero.
 */
export function formatTimestampForDisplay(
  value: string,
  locale: string = DEFAULT_DISPLAY_LOCALE,
): string {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const [hour, minute, second] = value.slice(11, 19).split(":").map(Number);
  const text = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: second === 0 ? "short" : "medium",
    timeZone: "UTC",
  }).format(Date.UTC(year, month - 1, day, hour, minute, second));
  return `${text} ${value.slice(19)}`;
}

/** Field-level validation of a typed DATE value (canonical and real). */
export function validateDate(value: string | null): string | null {
  if (value === null) return null;
  if (!CANONICAL_DATE.test(value)) return DATE_ERRORS.format;
  return parseDatePart(value) === "invalid" ? DATE_ERRORS.invalid : null;
}

/** Field-level validation of a typed TIMESTAMP value. */
export function validateTimestamp(value: string | null): string | null {
  if (value === null) return null;
  if (!CANONICAL_TIMESTAMP.test(value)) return TIMESTAMP_ERRORS.format;
  const result = parseTimestampText(value);
  return result.ok ? null : result.error;
}
