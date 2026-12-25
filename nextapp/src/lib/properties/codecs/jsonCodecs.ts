/**
 * Parsing, checking and formatting of JSON values (openBIS 7 `JSON`).
 * Decisions are logged in the Storybook page "Properties/Introduction",
 * section JSON.
 *
 * The value of a JSON field is the JSON text, not a parsed object: parsing
 * with `JSON.parse` and writing back with `JSON.stringify` would change the
 * data (`1.0` becomes `1`, integers beyond 2^53 are rounded, duplicate keys
 * are dropped). So the text is only checked, never round-tripped, and the
 * formatter below only moves whitespace.
 */
import type {
  PropertyCodec,
  PropertyParseResult,
  PropertyValidator,
} from "../model";
import { normalizeRawValue } from "../rawPropertyValue";

/** Where and why a text is not valid JSON. */
export interface JsonSyntaxError {
  /** What was expected at the position, e.g. `',' or '}'`. */
  expected: string;
  /** 1-based line and column of the position. */
  line: number;
  column: number;
  /** The text ended before the document did. */
  atEnd: boolean;
}

const WHITESPACE = new Set([" ", "\t", "\n", "\r"]);
const SIMPLE_ESCAPES = new Set(['"', "\\", "/", "b", "f", "n", "r", "t"]);
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const HEX4 = /[0-9a-fA-F]{4}/y;

class ScanError extends Error {
  constructor(
    readonly index: number,
    readonly expected: string,
  ) {
    super(expected);
  }
}

/**
 * Checks a text against the JSON grammar (RFC 8259) and returns the first
 * error with its line and column, or `null` when the text is valid. Unlike
 * `JSON.parse`, whose messages differ between browsers, the message is the
 * same everywhere and points at the position. Whitespace-only text is not
 * a document; callers treat it as unset.
 */
export function findJsonSyntaxError(text: string): JsonSyntaxError | null {
  let i = 0;

  const fail = (expected: string): never => {
    throw new ScanError(i, expected);
  };
  const skipWhitespace = () => {
    while (i < text.length && WHITESPACE.has(text[i])) i++;
  };
  const expect = (char: string) => {
    if (text[i] !== char) fail(`'${char}'`);
    i++;
  };

  function scanString() {
    i++; // opening quote
    for (;;) {
      if (i >= text.length) fail(`closing '"'`);
      const char = text[i];
      if (char === '"') {
        i++;
        return;
      }
      if (char === "\\") {
        const escaped = text[i + 1];
        if (escaped === "u") {
          HEX4.lastIndex = i + 2;
          if (!HEX4.test(text)) fail("4 hex digits after '\\u'");
          i += 6;
        } else if (escaped !== undefined && SIMPLE_ESCAPES.has(escaped)) {
          i += 2;
        } else {
          fail("a valid escape sequence");
        }
      } else if (char.charCodeAt(0) < 0x20) {
        fail(`'\\n' instead of a line break or control character in a string`);
      } else {
        i++;
      }
    }
  }

  function scanLiteral(word: string) {
    if (!text.startsWith(word, i)) fail("a value");
    i += word.length;
  }

  function scanNumber() {
    NUMBER.lastIndex = i;
    const match = NUMBER.exec(text);
    if (!match) fail("a number");
    i += match![0].length;
  }

  function scanContainer(close: "}" | "]") {
    i++; // opening bracket
    skipWhitespace();
    if (text[i] === close) {
      i++;
      return;
    }
    for (;;) {
      skipWhitespace();
      if (close === "}") {
        if (text[i] !== '"') fail("a property name in double quotes");
        scanString();
        skipWhitespace();
        expect(":");
        skipWhitespace();
      }
      scanValue();
      skipWhitespace();
      if (text[i] === ",") {
        i++;
        continue;
      }
      if (text[i] === close) {
        i++;
        return;
      }
      fail(`',' or '${close}'`);
    }
  }

  function scanValue() {
    const char = text[i];
    if (char === "{") scanContainer("}");
    else if (char === "[") scanContainer("]");
    else if (char === '"') scanString();
    else if (char === "t") scanLiteral("true");
    else if (char === "f") scanLiteral("false");
    else if (char === "n") scanLiteral("null");
    else if (char === "-" || (char >= "0" && char <= "9")) scanNumber();
    else fail("a value");
  }

  try {
    skipWhitespace();
    scanValue();
    skipWhitespace();
    if (i < text.length) fail("the end of the document");
    return null;
  } catch (error) {
    if (!(error instanceof ScanError)) throw error;
    const before = text.slice(0, error.index);
    const lineStart = before.lastIndexOf("\n") + 1;
    return {
      expected: error.expected,
      line: before.split("\n").length,
      column: error.index - lineStart + 1,
      atEnd: error.index >= text.length,
    };
  }
}

/** User-facing message of a syntax error. */
export function jsonSyntaxErrorMessage(error: JsonSyntaxError): string {
  return error.atEnd
    ? `Invalid JSON: the text ends too early, expected ${error.expected}`
    : `Invalid JSON at line ${error.line}, column ${error.column}: expected ${error.expected}`;
}

/**
 * Re-indents valid JSON text with two spaces per level, like
 * `JSON.stringify(value, null, 2)`, but without parsing it: strings,
 * numbers and key order stay exactly as written. Empty objects and arrays
 * stay on one line. Only call it on text `findJsonSyntaxError` accepts.
 */
export function formatJson(text: string, indent = "  "): string {
  let out = "";
  let depth = 0;
  let i = 0;
  const newline = () => "\n" + indent.repeat(depth);

  while (i < text.length) {
    const char = text[i];
    if (char === '"') {
      let end = i + 1;
      while (text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
      out += text.slice(i, end + 1);
      i = end + 1;
    } else if (WHITESPACE.has(char)) {
      i++;
    } else if (char === "{" || char === "[") {
      let next = i + 1;
      while (WHITESPACE.has(text[next])) next++;
      if (text[next] === (char === "{" ? "}" : "]")) {
        out += char + text[next];
        i = next + 1;
      } else {
        depth++;
        out += char + newline();
        i++;
      }
    } else if (char === "}" || char === "]") {
      depth--;
      out += newline() + char;
      i++;
    } else if (char === ",") {
      out += "," + newline();
      i++;
    } else if (char === ":") {
      out += ": ";
      i++;
    } else {
      out += char;
      i++;
    }
  }
  return out;
}

/**
 * Parses JSON text typed into the field: whitespace-only means unset,
 * anything else must be valid JSON. The text is kept exactly as typed (no
 * trimming, no formatting), so a stored value the user only looked at is
 * never written back changed.
 */
export function parseJsonInput(text: string): PropertyParseResult<string> {
  if (text.trim() === "") return { ok: true, value: null };
  const error = findJsonSyntaxError(text);
  return error
    ? { ok: false, error: jsonSyntaxErrorMessage(error) }
    : { ok: true, value: text };
}

/**
 * JSON: raw value ⇄ JSON text. A string must be valid JSON and is kept as
 * is (an invalid one is an invalid stored value). The native forms the API
 * may send are valid JSON documents themselves: a number or boolean is read
 * as its text, a list as a JSON array. Which form an openBIS 7 server sends
 * is confirmed in Phase 2. Writes the text unchanged.
 */
export const jsonCodec: PropertyCodec<string> = {
  parse(raw) {
    const value = normalizeRawValue(raw);
    if (value === null) return { ok: true, value: null };
    if (typeof value === "string") return parseJsonInput(value);
    return { ok: true, value: JSON.stringify(value) };
  },
  serialize: (value) => (value === null || value.trim() === "" ? null : value),
};

/** Field-level validation of JSON: the text must be valid JSON. */
export const validateJson: PropertyValidator<string> = (value) => {
  if (value === null) return null;
  const result = parseJsonInput(value);
  return result.ok ? null : result.error;
};
