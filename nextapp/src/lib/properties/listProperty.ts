import { getPropertyCodec } from "./codecs/codecRegistry";
import {
  objectReferenceValidator,
  type ObjectReferenceOption,
} from "./codecs/objectCodecs";
import { vocabularyTermValidator } from "./codecs/vocabularyCodecs";
import type {
  PropertyDataType,
  PropertyTypeDefinition,
  RawPropertyValue,
} from "./model";
import { normalizeRawValue } from "./rawPropertyValue";

/** Data type of the entries of each array type. */
const ARRAY_ENTRY_TYPE: Partial<Record<PropertyDataType, PropertyDataType>> = {
  ARRAY_INTEGER: "INTEGER",
  ARRAY_REAL: "REAL",
  ARRAY_STRING: "VARCHAR",
  ARRAY_TIMESTAMP: "TIMESTAMP",
};

/**
 * The property type of a single entry of a list, or `null` when the property
 * holds one value. A list is an `ARRAY_*` or a multi-value property; the
 * entries of a multi-value `ARRAY_*` are arrays, i.e. lists themselves.
 */
export function getEntryType(
  propertyType: PropertyTypeDefinition,
): PropertyTypeDefinition | null {
  if (propertyType.multiValue) return { ...propertyType, multiValue: false };
  const dataType = ARRAY_ENTRY_TYPE[propertyType.dataType];
  return dataType ? { ...propertyType, dataType } : null;
}

/** The entries of a stored list; none when it is unset. */
export function toEntries(
  raw: RawPropertyValue | undefined,
): RawPropertyValue[] {
  const value = normalizeRawValue(raw);
  if (value === null) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * How the entries of a list are placed: numbers follow each other in a line,
 * short texts are pills, everything else has a line per entry.
 */
export type ListLayout = "inline" | "pills" | "lines";

export function getListLayout({
  dataType,
  multiValue,
}: PropertyTypeDefinition): ListLayout {
  if (multiValue) {
    return dataType === "VARCHAR" || dataType === "CONTROLLEDVOCABULARY"
      ? "pills"
      : "lines";
  }
  return dataType === "ARRAY_INTEGER" || dataType === "ARRAY_REAL"
    ? "inline"
    : "lines";
}

/** What is wrong with one stored value; the same checks as in its field. */
function findValueError(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue,
  objects: readonly ObjectReferenceOption[],
): string | null {
  if (getEntryType(propertyType))
    return findListError(propertyType, raw, objects);
  const parsed = getPropertyCodec(propertyType)?.parse(raw);
  if (!parsed) return null;
  if (!parsed.ok) return parsed.error;
  switch (propertyType.dataType) {
    case "CONTROLLEDVOCABULARY":
      return vocabularyTermValidator(propertyType.vocabularyTerms ?? [])(
        parsed.value as string | null,
      );
    case "OBJECT":
      return objectReferenceValidator(
        objects,
        propertyType.objectTypeCode,
      )(parsed.value as string | null);
    default:
      return null;
  }
}

/** The first stored entry with an error, e.g. `Entry 2: …`, or `null`. */
export function findListError(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue | undefined,
  objects: readonly ObjectReferenceOption[],
): string | null {
  const entryType = getEntryType(propertyType);
  if (!entryType) return null;
  for (const [index, entry] of toEntries(raw).entries()) {
    const error = findValueError(entryType, entry, objects);
    if (error !== null) return `Entry ${index + 1}: ${error}`;
  }
  return null;
}

/**
 * A stored list for the clipboard: a line per entry, as a spreadsheet takes a
 * column. The numbers of an array that is an entry itself fill a row.
 */
export function toListCopyText(raw: RawPropertyValue | undefined): string {
  return toEntries(raw)
    .map((entry) =>
      Array.isArray(entry) ? entry.join("\t") : String(entry ?? ""),
    )
    .join("\n");
}
