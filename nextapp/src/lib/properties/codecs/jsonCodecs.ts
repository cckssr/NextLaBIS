/**
 * Parsing and validation of JSON values (openBIS 7 `JSON`). Decisions are
 * logged in the Storybook page "Properties/Introduction", section JSON.
 *
 * The value of a JSON field is the JSON text, not a parsed object: parsing
 * with `JSON.parse` and writing back with `JSON.stringify` would change the
 * data (`1.0` becomes `1`, integers beyond 2^53 are rounded, duplicate keys
 * are dropped). So the text is only checked, never round-tripped, and
 * `formatJson` only moves whitespace.
 */
import type {
  PropertyCodec,
  PropertyParseResult,
  PropertyValidator,
} from "../model";
import { normalizeRawValue } from "../rawPropertyValue";
import { findJsonSyntaxError, jsonSyntaxErrorMessage } from "./jsonSyntax";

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
