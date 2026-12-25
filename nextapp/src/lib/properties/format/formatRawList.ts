import type { PropertyTypeDefinition, RawPropertyValue } from "../model";
import { normalizeRawValue } from "../rawPropertyValue";

/** Entries shown; an array can hold a whole spectrum. */
export const RAW_LIST_LIMIT = 50;

/**
 * Text of a value that has no field yet (`ARRAY_*`, multi-value), or `null`
 * when unset. Vocabulary terms show their label, everything else as stored.
 */
export function formatRawList(
  propertyType: PropertyTypeDefinition,
  raw: RawPropertyValue | undefined,
): string | null {
  const value = normalizeRawValue(raw);
  if (value === null) return null;
  const items = Array.isArray(value) ? value : [value];
  if (items.length === 0) return null;

  const labels = new Map(
    propertyType.vocabularyTerms?.map((term) => [term.code, term.label]),
  );
  const shown = items
    .slice(0, RAW_LIST_LIMIT)
    .map((item) =>
      Array.isArray(item)
        ? `[${item.join(", ")}]`
        : (labels.get(String(item)) ?? String(item)),
    )
    .join(", ");
  const rest = items.length - RAW_LIST_LIMIT;
  return rest > 0 ? `${shown}, … (${rest} more)` : shown;
}
