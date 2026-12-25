/**
 * Parsing and validation of XML values. Decisions are logged in the
 * Storybook page "Properties/Introduction", section XML.
 */
import type { PropertyCodec, PropertyValidator } from "../model";
import { normalizeRawValue } from "../rawPropertyValue";
import { xmlSyntaxErrorMessage } from "./xmlSyntax";

/**
 * XML: raw string ⇄ `string`. A whitespace-only string means unset. A value
 * that is not well-formed XML (`xmlSyntaxErrorMessage`), a JSON number or
 * boolean and a list are invalid stored values: none of them is XML, and
 * openBIS itself rejects ill-formed XML on save. Stored text is never
 * changed on read: not trimmed, not reformatted, line breaks kept.
 */
export const xmlCodec: PropertyCodec<string> = {
  parse(raw) {
    const value = normalizeRawValue(raw);
    if (value === null) return { ok: true, value: null };
    if (typeof value !== "string") {
      return {
        ok: false,
        error: Array.isArray(value)
          ? "Stored value is a list, not XML"
          : "Stored value is not XML",
      };
    }
    if (value.trim() === "") return { ok: true, value: null };
    const error = xmlSyntaxErrorMessage(value);
    return error ? { ok: false, error } : { ok: true, value };
  },
  serialize: (value) => (value === null || value === "" ? null : value),
};

/**
 * Field-level validation of XML: well-formedness. Validation against the
 * property type's `schema` comes later.
 */
export const validateXml: PropertyValidator<string> = (value) =>
  value === null ? null : xmlSyntaxErrorMessage(value);
