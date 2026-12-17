/**
 * Parsing and validation of HYPERLINK values. Decisions are logged in
 * src/components/properties/HyperlinkPropertyField.mdx.
 */
import type {
  PropertyCodec,
  PropertyParseResult,
  PropertyValidator,
  RawPropertyValue,
} from "./model";
import { normalizeRawValue } from "./rawPropertyValue";

export const HYPERLINK_ERRORS = {
  invalid: "Enter a link starting with http:// or https://",
  notText: "The stored value is not a link",
} as const;

/** Schemes the field accepts. Everything else is never rendered as a link. */
const ALLOWED_SCHEME = /^https?:\/\//i;

/**
 * Parses what a user typed or pasted. Surrounding whitespace is dropped;
 * blank means unset. The text is otherwise kept exactly as typed (not
 * normalized through `URL`), so the stored value is what the user entered.
 */
export function parseHyperlinkInput(
  text: string,
): PropertyParseResult<string> {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: true, value: null };
  if (!ALLOWED_SCHEME.test(trimmed) || /\s/.test(trimmed)) {
    return { ok: false, error: HYPERLINK_ERRORS.invalid };
  }
  try {
    const url = new URL(trimmed);
    if (url.hostname === "") return { ok: false, error: HYPERLINK_ERRORS.invalid };
  } catch {
    return { ok: false, error: HYPERLINK_ERRORS.invalid };
  }
  return { ok: true, value: trimmed };
}

/** HYPERLINK: raw string ⇄ `string`. Native non-string values are invalid. */
export const hyperlinkCodec: PropertyCodec<string> = {
  parse(raw: RawPropertyValue) {
    const normalized = normalizeRawValue(raw);
    if (normalized === null) return { ok: true, value: null };
    if (typeof normalized !== "string") {
      return { ok: false, error: HYPERLINK_ERRORS.notText };
    }
    return parseHyperlinkInput(normalized);
  },
  serialize: (value) => value,
};

/** Field-level validation of a typed HYPERLINK value. */
export const validateHyperlink: PropertyValidator<string> = (value) => {
  if (value === null) return null;
  const result = parseHyperlinkInput(value);
  return result.ok ? null : result.error;
};
