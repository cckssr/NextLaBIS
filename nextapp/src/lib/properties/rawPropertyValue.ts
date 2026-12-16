import type { RawPropertyValue, RawPropertyValues } from "./model";

/**
 * Normalizes a raw openBIS value: `undefined` (property absent), `""` and an
 * empty list all mean "unset" and become `null`. The UI never stores `""`;
 * clearing an input unsets the property. Whitespace is kept; whether it is
 * meaningful is up to the data type's codec.
 */
export function normalizeRawValue(
  raw: RawPropertyValue | undefined,
): RawPropertyValue {
  if (raw === undefined || raw === null || raw === "") return null;
  if (Array.isArray(raw) && raw.length === 0) return null;
  return raw;
}

/** True when the raw value means "unset". */
export function isEmptyRawValue(raw: RawPropertyValue | undefined): boolean {
  return normalizeRawValue(raw) === null;
}

/** Reads one property of an entity, normalized. */
export function getRawPropertyValue(
  values: RawPropertyValues,
  code: string,
): RawPropertyValue {
  return normalizeRawValue(values[code]);
}
