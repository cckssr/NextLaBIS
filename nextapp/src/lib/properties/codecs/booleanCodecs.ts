import type {
  PropertyCodec,
  PropertyValidator,
  RawPropertyValue,
} from "../model";
import { normalizeRawValue } from "../rawPropertyValue";

/** Display text of the three BOOLEAN states, shared by view and edit mode. */
export const BOOLEAN_LABELS = {
  true: "Yes",
  false: "No",
  unset: "Not set",
} as const;

/** Text of a BOOLEAN value in view mode and next to the edit control. */
export function formatBooleanForDisplay(value: boolean | null): string {
  if (value === null) return BOOLEAN_LABELS.unset;
  return value ? BOOLEAN_LABELS.true : BOOLEAN_LABELS.false;
}

/**
 * Parses a raw BOOLEAN value. openBIS stores "true" / "false"; the API may
 * also return a native boolean. Case and surrounding whitespace are ignored
 * ("TRUE", " false"), as Java's `Boolean.parseBoolean` ignores case. Anything
 * else ("yes", "1", "ja") is an invalid stored value: openBIS itself would
 * read it as `false`, which silently loses information, so we show it with
 * an error instead.
 */
function parseRawBoolean(raw: RawPropertyValue) {
  const value = normalizeRawValue(raw);
  if (value === null) return { ok: true as const, value: null };
  if (typeof value === "boolean") return { ok: true as const, value };
  if (typeof value === "string") {
    const text = value.trim().toLowerCase();
    if (text === "true") return { ok: true as const, value: true };
    if (text === "false") return { ok: true as const, value: false };
  }
  return {
    ok: false as const,
    error: `Stored value "${String(value)}" is not Yes or No (true / false)`,
  };
}

/** BOOLEAN: raw "true" / "false" or native boolean ⇄ `boolean`. */
export const booleanCodec: PropertyCodec<boolean> = {
  parse: parseRawBoolean,
  // Strings, like the other codecs; native booleans are confirmed in Phase 2.
  serialize: (value) => (value === null ? null : String(value)),
};

/**
 * Field-level validation of a typed BOOLEAN value: every typed value is
 * valid. Kept so every data type has a validator; "unset" on a mandatory
 * property is a form-level error.
 */
export const validateBoolean: PropertyValidator<boolean> = () => null;
