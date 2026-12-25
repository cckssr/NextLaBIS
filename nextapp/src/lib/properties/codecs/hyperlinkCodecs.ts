/**
 * Parsing and validation of HYPERLINK values. Decisions are logged in
 * the Storybook page "Properties/Introduction", section HYPERLINK.
 */
import type {
  PropertyCodec,
  PropertyParseResult,
  PropertyValidator,
  RawPropertyValue,
} from "../model";
import { normalizeRawValue } from "../rawPropertyValue";

export const HYPERLINK_ERRORS = {
  invalid: "Enter a web address, e.g. https://example.org or www.example.org",
  notText: "The stored value is not a link",
} as const;

/** The schemes openBIS accepts. */
const LINK_SCHEME = /^(?:https?|ftp):\/\//i;
/** Any other scheme ("javascript:", "file:", "mailto:"); "host:8080" is not one. */
const OTHER_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i;

/**
 * Parses what a user typed or pasted. Surrounding whitespace is dropped;
 * blank means unset. An address without scheme ("www.example.org/x",
 * "example.org") gets `https://`; `http://`, `https://` and `ftp://` are
 * kept as typed, and the rest of the text is not normalized through `URL`. Other
 * schemes, whitespace inside and hosts without a dot (except `localhost`)
 * are errors.
 */
export function parseHyperlinkInput(text: string): PropertyParseResult<string> {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: true, value: null };
  if (/\s/.test(trimmed)) return { ok: false, error: HYPERLINK_ERRORS.invalid };
  const hasScheme = LINK_SCHEME.test(trimmed);
  if (!hasScheme && OTHER_SCHEME.test(trimmed)) {
    return { ok: false, error: HYPERLINK_ERRORS.invalid };
  }
  const value = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const { hostname } = new URL(value);
    if (hostname !== "localhost" && !hostname.includes(".")) {
      return { ok: false, error: HYPERLINK_ERRORS.invalid };
    }
  } catch {
    return { ok: false, error: HYPERLINK_ERRORS.invalid };
  }
  return { ok: true, value };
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
