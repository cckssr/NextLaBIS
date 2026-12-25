/**
 * Parsing and formatting of INTEGER and REAL values. Decisions are logged in
 * the Storybook page "Properties/Introduction", section INTEGER and REAL.
 */
import type { PropertyParseResult, RawPropertyValue } from "../model";
import { DEFAULT_DISPLAY_LOCALE, decimalSeparator } from "./displayLocale";
import { normalizeRawValue } from "../rawPropertyValue";

export const NUMBER_ERRORS = {
  integer: "Enter a whole number, e.g. 42",
  real: "Enter a number, e.g. 1.5, 1,5 or 1.5e-3",
  twoSeparators: "Use either . or , as decimal separator, not both",
  tooLarge: "The number is too large",
  integerRange: "openBIS stores whole numbers only up to ±9.2 × 10¹⁸",
} as const;

/** Range of a Java long, the type openBIS stores INTEGER values in. */
const INTEGER_MIN = -(2n ** 63n);
const INTEGER_MAX = 2n ** 63n - 1n;

export function isInIntegerRange(value: bigint): boolean {
  return value >= INTEGER_MIN && value <= INTEGER_MAX;
}

/** Narrow no-break space, used to group thousands in view mode (SI style). */
export const THOUSANDS_SEPARATOR = "\u202F";

/** Spaces users may type or paste between digit groups. */
const GROUPING_SPACES = /[ \u00A0\u2009\u202F]/g;
/** Minus-like characters from copied text: minus sign, figure dash, en dash. */
const MINUS_SIGNS = /[\u2212\u2012\u2013]/g;
/** A machine-format number: what the API sends, and normalized user input. */
const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

const FROM_SUPERSCRIPT: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁻": "-",
  "⁺": "+",
};
const TO_SUPERSCRIPT: Record<string, string> = Object.fromEntries(
  Object.entries(FROM_SUPERSCRIPT).map(([sup, plain]) => [plain, sup]),
);

function toNumber(text: string): PropertyParseResult<number> {
  const value = Number(text);
  return Number.isFinite(value)
    ? { ok: true, value }
    : { ok: false, error: NUMBER_ERRORS.tooLarge };
}

/**
 * Exact value of a whole number in machine format, also written as "4.0" or
 * "1.5e3". Works on the digits, because `Number` rounds beyond 2^53.
 */
function toInteger(
  text: string,
  notWholeError: string,
): PropertyParseResult<bigint> {
  const [mantissa, exponentText = "0"] = text.toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa.replace(/^[+-]/, "").split(".");
  const allDigits = (whole + fraction).replace(/^0+/, "");
  if (allDigits === "") return { ok: true, value: 0n };
  const digits = allDigits.replace(/0+$/, "");
  const zeros =
    Number(exponentText) - fraction.length + allDigits.length - digits.length;
  if (zeros < 0) return { ok: false, error: notWholeError };
  // Checked before building the number: "1e999999999" must not allocate it.
  if (digits.length + zeros > String(INTEGER_MAX).length) {
    return { ok: false, error: NUMBER_ERRORS.integerRange };
  }
  const abs = BigInt(digits + "0".repeat(zeros));
  const value = text.startsWith("-") ? -abs : abs;
  return isInIntegerRange(value)
    ? { ok: true, value }
    : { ok: false, error: NUMBER_ERRORS.integerRange };
}

/**
 * Turns what a user typed or pasted into machine format, or reports why it
 * cannot be a number. Accepted:
 *
 * - "." or "," as decimal separator (never both, never twice);
 * - spaces between digit groups ("1 000 000", also narrow/no-break spaces);
 * - powers of ten as `1.5e-3`, `1.5E-3`, `1.5×10^-3`, `1.5 x 10^-3`, or as
 *   view mode shows them, `1.5 × 10⁻³` (so copy from view, paste into edit
 *   works);
 * - a minus sign copied from typeset text ("−20").
 */
function normalizeNumberInput(text: string): string | { error: string } {
  let s = text.trim().replace(MINUS_SIGNS, "-").replace(GROUPING_SPACES, "");
  s = s.replace(
    /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g,
    (sup) => "^" + [...sup].map((c) => FROM_SUPERSCRIPT[c]).join(""),
  );
  s = s.replace(/^(.+?)[×xX*·]10\^?([+-]?\d+)$/, "$1e$2");

  const dots = (s.match(/\./g) ?? []).length;
  const commas = (s.match(/,/g) ?? []).length;
  if (dots > 0 && commas > 0) return { error: NUMBER_ERRORS.twoSeparators };
  return s.replace(",", ".");
}

function parseInput<TValue>(
  text: string,
  error: string,
  convert: (machineText: string) => PropertyParseResult<TValue>,
): PropertyParseResult<TValue> {
  if (text.trim() === "") return { ok: true, value: null };
  const normalized = normalizeNumberInput(text);
  if (typeof normalized !== "string") return { ok: false, ...normalized };
  if (!NUMBER_PATTERN.test(normalized)) return { ok: false, error };
  return convert(normalized);
}

/** Parses user input of a REAL. An empty input means unset (`null`). */
export function parseNumberInput(text: string): PropertyParseResult<number> {
  return parseInput(text, NUMBER_ERRORS.real, toNumber);
}

/** Parses user input of an INTEGER. An empty input means unset (`null`). */
export function parseIntegerInput(text: string): PropertyParseResult<bigint> {
  return parseInput(text, NUMBER_ERRORS.integer, (machineText) =>
    toInteger(machineText, NUMBER_ERRORS.integer),
  );
}

/**
 * Parses a raw REAL from openBIS: a machine-format string ("." decimal,
 * optional exponent) or a native number. Stricter than user input: "0,87"
 * is an invalid stored value, not 0.87.
 */
export function parseRawNumber(
  raw: RawPropertyValue | undefined,
): PropertyParseResult<number> {
  const value = normalizeRawValue(raw);
  if (value === null) return { ok: true, value: null };
  const text = String(value).trim();
  if (typeof value === "number") return toNumber(text);
  if (typeof value !== "string" || !NUMBER_PATTERN.test(text)) {
    return {
      ok: false,
      error: `Stored value "${String(value)}" is not a number`,
    };
  }
  return toNumber(text);
}

/**
 * Parses a raw INTEGER from openBIS, like `parseRawNumber`. A native number
 * beyond 2^53 is refused: it was already rounded when the JSON was read, and
 * saving it would write the rounded value back.
 */
export function parseRawInteger(
  raw: RawPropertyValue | undefined,
): PropertyParseResult<bigint> {
  const value = normalizeRawValue(raw);
  if (value === null) return { ok: true, value: null };
  const text = String(value).trim();
  const error = `Stored value "${String(value)}" is not a whole number`;
  const isNumeric = typeof value === "string" || typeof value === "number";
  if (!isNumeric || !NUMBER_PATTERN.test(text)) return { ok: false, error };
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    !Number.isSafeInteger(value)
  ) {
    return {
      ok: false,
      error: `Stored value "${text}" is too large to be read exactly`,
    };
  }
  return toInteger(text, error);
}

function groupThousands(digits: string): string {
  // SI / ISO 80000: four-digit numbers stay ungrouped ("2026", not "2 026").
  if (digits.length < 5) return digits;
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR);
}

function toSuperscript(text: string): string {
  return [...text].map((c) => TO_SUPERSCRIPT[c] ?? c).join("");
}

/**
 * View-mode text of a REAL, without rounding: the locale's decimal
 * separator ("1.5" in en-US, "1,5" in de-DE), thousands grouped with narrow
 * spaces from five digits on in every locale (SI style), and very small or
 * very large values as powers of ten ("1.2 × 10⁻⁸"). Edit mode accepts all
 * of these back, so view text can be pasted.
 */
export function formatNumberForDisplay(
  value: number,
  locale: string = DEFAULT_DISPLAY_LOCALE,
): string {
  const separator = decimalSeparator(locale);
  const abs = Math.abs(value);
  if (value !== 0 && (abs < 1e-4 || abs >= 1e9)) {
    const [mantissa, exponent] = value.toExponential().split("e");
    return `${mantissa.replace(".", separator)} × 10${toSuperscript(String(Number(exponent)))}`;
  }
  const [integerPart, fraction] = String(value).split(".");
  const sign = integerPart.startsWith("-") ? "-" : "";
  const grouped = groupThousands(integerPart.replace("-", ""));
  return `${sign}${grouped}${fraction ? `${separator}${fraction}` : ""}`;
}

/** View-mode text of an INTEGER: every digit, thousands grouped. */
export function formatIntegerForDisplay(value: bigint): string {
  const sign = value < 0n ? "-" : "";
  return sign + groupThousands(String(value).replace("-", ""));
}

/**
 * Edit-mode text of a number: no grouping, exponent as "e" ("1.5e-8"), with
 * the locale's decimal separator ("1,5e-8" in de-DE).
 */
export function formatNumberForInput(
  value: number | bigint,
  locale: string = DEFAULT_DISPLAY_LOCALE,
): string {
  return String(value)
    .replace("e+", "e")
    .replace(".", decimalSeparator(locale));
}
