/**
 * Parsing and normalization of text values (VARCHAR; MULTILINE_VARCHAR
 * later). Decisions are logged in the Storybook page "Properties/Introduction",
 * section VARCHAR.
 */
import type { PropertyCodec, PropertyValidator } from "./model";
import { normalizeRawValue } from "./rawPropertyValue";

/**
 * Normalizes typed or pasted text before it becomes a value: Unicode NFC
 * (text pasted from PDFs often has decomposed accents, which breaks search
 * and comparison; NFC looks identical), edges trimmed. Whitespace-only text
 * means unset (`null`). Inner whitespace is kept.
 */
export function normalizeTextInput(text: string): string | null {
  const normalized = text.normalize("NFC").trim();
  return normalized === "" ? null : normalized;
}

/** Joins the lines of pasted text with single spaces (single-line inputs). */
export function toSingleLine(text: string): string {
  return text.replace(/\s*[\r\n]+\s*/g, " ");
}

/**
 * VARCHAR: raw string ⇄ `string`. A JSON number or boolean is read as its
 * text; a whitespace-only string means unset; a list is an invalid stored
 * value (a single-value property cannot hold one). Stored text is never
 * trimmed or normalized on read: only what the user edits is.
 */
export const varcharCodec: PropertyCodec<string> = {
  parse(raw) {
    const value = normalizeRawValue(raw);
    if (value === null) return { ok: true, value: null };
    if (Array.isArray(value)) {
      return { ok: false, error: "Stored value is a list, not a single text" };
    }
    const text = String(value);
    return { ok: true, value: text.trim() === "" ? null : text };
  },
  serialize: (value) => (value === null || value === "" ? null : value),
};

/**
 * Field-level validation of VARCHAR: none yet. openBIS has no length or
 * format rule on the property type; the assignment's `pattern` is applied
 * once its pattern types are confirmed (decision 13).
 */
export const validateVarchar: PropertyValidator<string> = () => null;
