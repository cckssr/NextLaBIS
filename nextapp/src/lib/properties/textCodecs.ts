/**
 * Parsing and normalization of text values (VARCHAR, MULTILINE_VARCHAR).
 * Decisions are logged in the Storybook pages "Properties/Introduction",
 * section VARCHAR, and "Properties/Multiline Text".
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

/**
 * `normalizeTextInput` for multi-line text: Windows and old Mac line breaks
 * (CRLF, CR) become LF first. Only the edges of the whole text are trimmed;
 * blank lines, indentation and trailing spaces inside it are kept.
 */
export function normalizeMultilineTextInput(text: string): string | null {
  return normalizeTextInput(text.replace(/\r\n?/g, "\n"));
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

/**
 * MULTILINE_VARCHAR: same rules as VARCHAR. openBIS differs only in storage
 * (no length limit) and in allowing line breaks, which the codec keeps
 * either way.
 */
export const multilineVarcharCodec: PropertyCodec<string> = varcharCodec;

/** Field-level validation of MULTILINE_VARCHAR: none (see `validateVarchar`). */
export const validateMultilineVarchar: PropertyValidator<string> =
  validateVarchar;
