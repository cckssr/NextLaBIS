import { booleanCodec } from "./booleanCodecs";
import { dateCodec, timestampCodec } from "./dateTimeCodecs";
import { hyperlinkCodec } from "./hyperlinkCodecs";
import { jsonCodec } from "./jsonCodecs";
import { listCodec } from "./listCodec";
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
 * The codec of a property type, or `null` when its values cannot be parsed
 * yet. Multi-value properties hold a list whatever their data type is: the
 * codec of the data type would report the list as invalid, and a correction
 * would replace it with one value.
 */
export function getPropertyCodec(
  propertyType: PropertyTypeDefinition,
): PropertyCodec<unknown> | null {
  if (propertyType.multiValue) return null;
  return PROPERTY_CODECS[propertyType.dataType];
}
