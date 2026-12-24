/**
 * The check of `pattern` + `patternType` on a property assignment, as openBIS
 * 7 runs it on saving (class `PatternCompiler` of the server). It turns every
 * pattern into a Java regular expression that has to match the whole stored
 * text. Decision 13 in "Properties/Introduction": the server has the last
 * word, so everything this module cannot decide exactly like the server is
 * left to it.
 */
import type {
  PropertyAssignment,
  PropertyDataType,
  PropertyPatternType,
  RawPropertyValue,
  RawPropertyValues,
} from "./model";

/** Decides about one text; built once per pattern. */
interface CompiledPattern {
  matches: (text: string) => boolean;
  /** Tells the user the rule. */
  message: string;
}

/** `null`: only the server can decide. */
type PatternCompiler = (pattern: string) => CompiledPattern | null;

/** More are cut off in the message. */
const MAX_VALUES_IN_MESSAGE = 8;

/** Splits like Java: empty parts at the end do not count. */
function splitAtCommas(pattern: string, separator: RegExp): string[] {
  const parts = pattern.split(separator);
  while (parts.at(-1) === "") parts.pop();
  return parts;
}

/**
 * VALUES: texts in quotes, separated by commas. A backslash keeps a comma
 * from separating, but openBIS leaves it in the text.
 */
const compileValues: PatternCompiler = (pattern) => {
  const values = splitAtCommas(pattern, /(?<!\\),/).map(
    (part) => /^["“](.*)["”]$/s.exec(part.trim())?.[1],
  );
  if (values.length === 0 || values.includes(undefined)) return null;
  const shown = values.slice(0, MAX_VALUES_IN_MESSAGE).join(", ");
  const rest = values.length > MAX_VALUES_IN_MESSAGE ? ", …" : "";
  return {
    matches: (text) => values.includes(text),
    message: `Allowed values: ${shown}${rest}`,
  };
};

interface IntegerRange {
  min: bigint;
  max: bigint;
}

/** One end of a range; brackets are allowed. Longer numbers overflow a long. */
const RANGE_END = String.raw`[([]?(-?\d{1,18})[)\]]?`;
const RANGE = new RegExp(`^${RANGE_END}-${RANGE_END}$`);

function parseRange(part: string): IntegerRange | null {
  const match = RANGE.exec(part);
  if (!match) return null;
  const [a, b] = [BigInt(match[1]), BigInt(match[2])];
  return a <= b ? { min: a, max: b } : { min: b, max: a };
}

/**
 * openBIS compares the digits before the decimal point, so 100.5 is within
 * 1-100, and knows no exponents, so 1.0E-9 is in no range. A range up to 0
 * takes the 0 only without decimals.
 */
function isInRange(text: string, { min, max }: IntegerRange): boolean {
  const match = /^(-?)(\d+)(\.\d+)?$/.exec(text);
  if (!match) return false;
  const [, sign, digits, decimals] = match;
  const integer = BigInt(digits);
  if (sign) {
    const hasLeadingZero = digits.length > 1 && digits.startsWith("0");
    if (min >= 0n || hasLeadingZero) return false;
    return integer <= -min && integer >= (max < 0n ? -max : 0n);
  }
  if (max < 0n) return false;
  if (max === 0n && min < 0n) return integer === 0n && !decimals;
  return integer <= max && integer >= (min > 0n ? min : 0n);
}

/** RANGES: integer ranges such as `1-10, (-5)-(-1)`. */
const compileRanges: PatternCompiler = (pattern) => {
  const ranges = splitAtCommas(pattern.replace(/\s+/g, ""), /,/).map(
    parseRange,
  );
  if (ranges.length === 0 || ranges.includes(null)) return null;
  const known = ranges.filter((range) => range !== null);
  const shown = known.map(({ min, max }) => `${min} to ${max}`).join(", ");
  return {
    matches: (text) => known.some((range) => isInRange(text, range)),
    message: `Allowed range: ${shown}`,
  };
};

/** The escapes that are known, written so that they mean the same as in Java. */
const JS_ESCAPES: Record<string, string> = {
  d: "\\d",
  D: "\\D",
  w: "\\w",
  W: "\\W",
  s: "[ \\t\\n\\v\\f\\r]",
  S: "[^ \\t\\n\\v\\f\\r]",
  t: "\\t",
  n: "\\n",
  r: "\\r",
  f: "\\f",
};

/** The same within a class; `""` cannot be written there. */
const JS_CLASS_ESCAPES: Record<string, string> = {
  ...JS_ESCAPES,
  s: " \\t\\n\\v\\f\\r",
  S: "",
};

const JS_SYNTAX = /[\\^$.*+?()[\]{}|/]/;

/** Reads the class that starts at `start`, or `null` if it is not a plain one. */
function translateClass(
  chars: readonly string[],
  start: number,
): { source: string; end: number } | null {
  let index = start + 1;
  let source = "[";
  if (chars[index] === "^") {
    source += "^";
    index += 1;
  }
  const first = index;
  for (; index < chars.length; index += 1) {
    const char = chars[index];
    if (char === "]") {
      return index === first ? null : { source: `${source}]`, end: index };
    }
    // Classes in classes and intersections exist only in Java.
    if (char === "[" || (char === "&" && chars[index + 1] === "&")) return null;
    if (char === "\\") {
      index += 1;
      const escaped = translateEscape(chars[index], JS_CLASS_ESCAPES);
      if (!escaped) return null;
      // Would become a range from the last whitespace character.
      if (chars[index] === "s" && chars[index + 1] === "-") return null;
      source += chars[index] === "-" ? "\\-" : escaped;
    } else {
      source += char === "-" ? "-" : escapeLiteral(char);
    }
  }
  return null;
}

function escapeLiteral(char: string): string {
  return JS_SYNTAX.test(char) ? `\\${char}` : char;
}

/** An escaped letter has a meaning, anything else stands for itself. */
function translateEscape(
  char: string | undefined,
  escapes: Record<string, string>,
): string | null {
  if (char === undefined) return null;
  if (/[A-Za-z0-9]/.test(char)) return escapes[char] ?? null;
  // `_` and characters beyond ASCII: not worth finding out.
  return /[!-~\s]/.test(char) && char !== "_" ? escapeLiteral(char) : null;
}

/**
 * The JavaScript source of a Java regular expression, or `null` if it uses
 * anything that is not known to mean the same in both.
 */
export function translateJavaRegex(pattern: string): string | null {
  const chars = Array.from(pattern);
  let source = "";
  let depth = 0;
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    switch (char) {
      case "\\": {
        index += 1;
        const escaped = translateEscape(chars[index], JS_ESCAPES);
        if (!escaped) return null;
        source += escaped;
        break;
      }
      case "[": {
        const translated = translateClass(chars, index);
        if (!translated) return null;
        source += translated.source;
        index = translated.end;
        break;
      }
      case ".":
        source += "[^\\n\\r\\u0085\\u2028\\u2029]";
        break;
      case "(": {
        depth += 1;
        source += "(";
        if (chars[index + 1] !== "?") break;
        const kind = chars[index + 2];
        if (kind !== ":" && kind !== "=" && kind !== "!") return null;
        source += `?${kind}`;
        index += 2;
        break;
      }
      case ")":
        depth -= 1;
        source += ")";
        break;
      case "*":
      case "+":
      case "?":
      case "{": {
        const quantifier = /^(?:[*+?]|\{\d{1,4}(?:,\d{0,4})?\})/.exec(
          chars.slice(index, index + 11).join(""),
        )?.[0];
        if (!quantifier) return null;
        source += quantifier;
        index += quantifier.length - 1;
        if (chars[index + 1] === "?") {
          source += "?";
          index += 1;
        }
        // Possessive in Java, or a quantifier of a quantifier.
        if (/[*+?{]/.test(chars[index + 1] ?? "")) return null;
        break;
      }
      case "$": {
        // Elsewhere, Java also accepts it before a line break at the end.
        const next = chars[index + 1];
        if (depth > 0 || (next !== undefined && next !== "|")) return null;
        source += "$";
        break;
      }
      case "^":
      case "|":
        source += char;
        break;
      default:
        source += escapeLiteral(char);
    }
  }
  return source;
}

/** PATTERN: a Java regular expression. */
const compileRegex: PatternCompiler = (pattern) => {
  const source = translateJavaRegex(pattern);
  if (source === null) return null;
  let regex: RegExp;
  try {
    regex = new RegExp(`^(?:${source})$`, "u");
  } catch {
    return null;
  }
  // The anchors say nothing here: the whole text has to match anyway.
  const shown = pattern.replace(/^\^/, "").replace(/(?<!\\)\$$/, "");
  return {
    matches: (text) => regex.test(text),
    message: `Required format: ${shown}`,
  };
};

const PATTERN_COMPILERS: Record<PropertyPatternType, PatternCompiler> = {
  // The server stores no type then, and checks nothing.
  NONE: () => null,
  PATTERN: compileRegex,
  VALUES: compileValues,
  RANGES: compileRanges,
};

/** A REAL as Java writes it, e.g. `5` as `5.0` and `1e-9` as `1.0E-9`. */
export function toJavaDoubleText(value: number): string {
  if (value === 0) return Object.is(value, -0) ? "-0.0" : "0.0";
  const magnitude = Math.abs(value);
  if (magnitude >= 1e-3 && magnitude < 1e7) {
    const text = String(value);
    return text.includes(".") ? text : `${text}.0`;
  }
  const [mantissa, exponent] = value.toExponential().split("e");
  const decimals = mantissa.includes(".") ? "" : ".0";
  return `${mantissa}${decimals}E${Number(exponent)}`;
}

const asText = (raw: string | number | boolean) => String(raw);

/**
 * The text openBIS stores for a raw value, which is what it checks. Types
 * that are missing are left to the server: it writes a TIMESTAMP in its own
 * time zone, and the others cannot have a pattern.
 */
const TO_STORED_TEXT: Partial<
  Record<PropertyDataType, (raw: string | number | boolean) => string>
> = {
  VARCHAR: asText,
  MULTILINE_VARCHAR: asText,
  HYPERLINK: asText,
  INTEGER: asText,
  DATE: asText,
  REAL: (raw) => toJavaDoubleText(Number(raw)),
};

/**
 * Why openBIS would reject a value because of the assignment's pattern, or
 * `null`. Also `null` when only the server can tell.
 */
export function getPatternError(
  { propertyType, pattern, patternType }: PropertyAssignment,
  raw: RawPropertyValue,
): string | null {
  if (!pattern?.trim() || !patternType || propertyType.multiValue) return null;
  const toStoredText = TO_STORED_TEXT[propertyType.dataType];
  if (!toStoredText || raw === null || typeof raw === "object") return null;
  // Unset for openBIS, whatever the pattern says.
  if (String(raw).trim() === "") return null;
  // The API types it as a plain string, so it can be one unknown here.
  const compiled = PATTERN_COMPILERS[patternType]?.(pattern);
  if (!compiled || compiled.matches(toStoredText(raw))) return null;
  return compiled.message;
}

/** Errors of the values about to be saved, by property code. */
export function findPatternErrors(
  assignments: readonly PropertyAssignment[],
  patch: RawPropertyValues,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const assignment of assignments) {
    const { code } = assignment.propertyType;
    const error = getPatternError(assignment, patch[code] ?? null);
    if (error) errors[code] = error;
  }
  return errors;
}
