import { formatBooleanForDisplay } from "../codecs/booleanCodecs";
import { getPropertyCodec } from "../codecs/codecRegistry";
import { formatDateForDisplay, formatTimestampForDisplay } from "./dateTime";
import { formatRawList } from "./formatRawList";
import type { PropertyTypeDefinition, RawPropertyValue } from "../model";
import { isRichTextProperty, toPlainText } from "@/lib/richText/richTextValue";
import { findJsonSyntaxError, formatJson } from "../codecs/jsonSyntax";
import {
  formatIntegerForDisplay,
  formatNumberForDisplay,
} from "./numberFormat";
import {
  findObjectReference,
  type ObjectReferenceOption,
} from "../codecs/objectCodecs";

export interface PropertyValueFormat {
  locale: string;
  timeZone: string;
  /** Objects whose code replaces their permId. */
  objects: readonly ObjectReferenceOption[];
}

/**
 * A raw value as one line of text, written as its field shows it, or `null`
 * when unset. For places that name a value next to its field; a value that
 * does not parse is returned as stored.
 */
export function formatPropertyValue(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue | undefined,
  { locale, timeZone, objects }: PropertyValueFormat,
): string | null {
  const text = formatRawList(propertyType, raw);
  const parsed = getPropertyCodec(propertyType)?.parse(raw ?? null);
  if (text === null || !parsed?.ok || parsed.value === null) return text;
  // The codec registry guarantees the type of the value per data type.
  const { value } = parsed;
  if (isRichTextProperty(propertyType)) return toPlainText(value as string);
  switch (propertyType.dataType) {
    case "INTEGER":
      return formatIntegerForDisplay(value as bigint);
    case "REAL":
      return formatNumberForDisplay(value as number, locale);
    case "BOOLEAN":
      return formatBooleanForDisplay(value as boolean);
    case "DATE":
      return formatDateForDisplay(value as string, locale);
    case "TIMESTAMP":
      return formatTimestampForDisplay(value as string, locale, timeZone);
    case "OBJECT":
      return findObjectReference(value as string, objects)?.code ?? text;
    default:
      return text;
  }
}

/**
 * Like `formatPropertyValue`, with the line breaks the field shows: formatted
 * JSON instead of the stored text.
 */
export function formatPropertyText(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue | undefined,
  format: PropertyValueFormat,
): string | null {
  const text = formatPropertyValue(propertyType, raw, format);
  return propertyType.dataType === "JSON" &&
    text !== null &&
    findJsonSyntaxError(text) === null
    ? formatJson(text)
    : text;
}
