import { booleanCodec } from "./booleanCodecs";
import { dateCodec, timestampCodec } from "./dateTimeCodecs";
import { hyperlinkCodec } from "./hyperlinkCodecs";
import { jsonCodec } from "./jsonCodecs";
import { listCodec, setCodec } from "./listCodec";
import { materialCodec } from "./materialCodecs";
import type {
  PropertyCodec,
  PropertyDataType,
  PropertyTypeDefinition,
} from "../model";
import { integerCodec, realCodec } from "./numericCodecs";
import { objectCodec } from "./objectCodecs";
import { multilineVarcharCodec, varcharCodec } from "./textCodecs";
import { vocabularyCodec } from "./vocabularyCodecs";
import { xmlCodec } from "./xmlCodecs";

/** Codec of each data type. */
const PROPERTY_CODECS: Record<PropertyDataType, PropertyCodec<unknown>> = {
  INTEGER: integerCodec,
  REAL: realCodec,
  BOOLEAN: booleanCodec,
  VARCHAR: varcharCodec,
  MULTILINE_VARCHAR: multilineVarcharCodec,
  HYPERLINK: hyperlinkCodec,
  DATE: dateCodec,
  TIMESTAMP: timestampCodec,
  CONTROLLEDVOCABULARY: vocabularyCodec,
  OBJECT: objectCodec,
  MATERIAL: materialCodec,
  XML: xmlCodec,
  JSON: jsonCodec,
  ARRAY_INTEGER: listCodec(integerCodec, "; "),
  ARRAY_REAL: listCodec(realCodec, "; "),
  ARRAY_STRING: listCodec(varcharCodec, "\n"),
  ARRAY_TIMESTAMP: listCodec(timestampCodec, "\n"),
};

/**
 * Codec of the list that a multi-value property holds, for the data types
 * that have a field for it. References are read like codes, without a check
 * of their form: one wrong entry must not make the whole list invalid, and
 * the field checks each of them anyway.
 *
 * In the text of a list, the entries have a line each. Arrays with a line per
 * text have an empty line between them.
 */
const MULTI_VALUE_CODECS: Partial<
  Record<PropertyDataType, PropertyCodec<unknown>>
> = {
  INTEGER: listCodec(integerCodec, "\n"),
  REAL: listCodec(realCodec, "\n"),
  BOOLEAN: listCodec(booleanCodec, "\n"),
  VARCHAR: listCodec(varcharCodec, "\n"),
  HYPERLINK: listCodec(hyperlinkCodec, "\n"),
  DATE: listCodec(dateCodec, "\n"),
  TIMESTAMP: listCodec(timestampCodec, "\n"),
  CONTROLLEDVOCABULARY: listCodec(vocabularyCodec, "; "),
  OBJECT: setCodec(vocabularyCodec, "; "),
  ARRAY_INTEGER: listCodec(PROPERTY_CODECS.ARRAY_INTEGER, "\n"),
  ARRAY_REAL: listCodec(PROPERTY_CODECS.ARRAY_REAL, "\n"),
  ARRAY_STRING: listCodec(PROPERTY_CODECS.ARRAY_STRING, "\n\n"),
  ARRAY_TIMESTAMP: listCodec(PROPERTY_CODECS.ARRAY_TIMESTAMP, "\n\n"),
};

/**
 * The codec of a property type, or `null` when its values cannot be edited
 * yet. The codec of the data type must not read a multi-value property: it
 * would report the list as invalid, and a correction would replace it with
 * one value.
 */
export function getPropertyCodec(
  propertyType: PropertyTypeDefinition,
): PropertyCodec<unknown> | null {
  if (propertyType.multiValue)
    return MULTI_VALUE_CODECS[propertyType.dataType] ?? null;
  return PROPERTY_CODECS[propertyType.dataType];
}
