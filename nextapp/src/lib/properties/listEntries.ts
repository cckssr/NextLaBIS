import type { RawPropertyValue } from "./model";
import { normalizeRawValue } from "./rawPropertyValue";

/** The entries of a stored list; none when it is unset. */
export function toEntries(
  raw: RawPropertyValue | undefined,
): RawPropertyValue[] {
  const value = normalizeRawValue(raw);
  if (value === null) return [];
  return Array.isArray(value) ? value : [value];
}
