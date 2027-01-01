import { formatBooleanForDisplay } from "../codecs/booleanCodecs";
import { getPropertyCodec } from "../codecs/codecRegistry";
import { formatDateForDisplay, formatTimestampForDisplay } from "./dateTime";
import { findVocabularyTerm } from "../codecs/vocabularyCodecs";
import { toEntries } from "../listEntries";
import { getEntryType, getListLayout } from "../listProperty";
import type { PropertyTypeDefinition, RawPropertyValue } from "../model";
import { normalizeRawValue } from "../rawPropertyValue";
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

/** Entries of a list that are shown; an array can hold a whole spectrum. */
export const LIST_LIMIT = 50;

/** Stands for an empty text in a list. */
export const EMPTY_ENTRY = "(empty)";

/** Separates the arrays of a multi-value array in a line of text. */
const ARRAY_SEPARATOR = " | ";

/** Says how many entries are not shown, or `null` when all are. */
export function toHiddenCountText(count: number): string | null {
  return count > LIST_LIMIT ? `… (${count - LIST_LIMIT} more)` : null;
}

/**
 * The entries of a list as text, cut after `LIST_LIMIT`. Entries are
 * separated by semicolons, because a comma can be a decimal separator.
 */
function formatList(
  entryType: PropertyTypeDefinition,
  raw: RawPropertyValue,
  format: PropertyValueFormat,
  separator = getEntryType(entryType) ? ARRAY_SEPARATOR : "; ",
): string {
  const entries = toEntries(raw);
  const shown = entries
    .slice(0, LIST_LIMIT)
    .map((entry) => formatPropertyValue(entryType, entry, format));
  const hidden = toHiddenCountText(entries.length);
  return [
    ...shown.map((text) => text ?? EMPTY_ENTRY),
    ...(hidden ? [hidden] : []),
  ].join(separator);
}

/**
 * A raw value as one line of text, written as its field shows it, or `null`
 * when unset. For places that name a value next to its field; a value that
 * does not parse is returned as stored.
 */
export function formatPropertyValue(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue | undefined,
  format: PropertyValueFormat,
): string | null {
  const stored = normalizeRawValue(raw);
  if (stored === null) return null;
  const entryType = getEntryType(propertyType);
  if (entryType) return formatList(entryType, stored, format);

  const { locale, timeZone, objects } = format;
  const text = Array.isArray(stored) ? stored.join("; ") : String(stored);
  const parsed = getPropertyCodec(propertyType)?.parse(stored);
  if (!parsed?.ok || parsed.value === null) return text;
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
    case "CONTROLLEDVOCABULARY":
      return (
        findVocabularyTerm(propertyType.vocabularyTerms ?? [], value as string)
          ?.label ?? text
      );
    case "OBJECT":
      return findObjectReference(value as string, objects)?.code ?? text;
    default:
      return text;
  }
}

/**
 * Like `formatPropertyValue`, with the line breaks the field shows: formatted
 * JSON instead of the stored text, and a line for each entry of a list that is
 * shown that way.
 */
export function formatPropertyText(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue | undefined,
  format: PropertyValueFormat,
): string | null {
  const stored = normalizeRawValue(raw);
  const entryType = getEntryType(propertyType);
  if (entryType && stored !== null && getListLayout(propertyType) === "lines") {
    return formatList(entryType, stored, format, "\n");
  }
  const text = formatPropertyValue(propertyType, raw, format);
  return propertyType.dataType === "JSON" &&
    text !== null &&
    findJsonSyntaxError(text) === null
    ? formatJson(text)
    : text;
}
