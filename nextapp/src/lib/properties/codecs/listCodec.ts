import { toEntries } from "../listEntries";
import type { PropertyCodec } from "../model";

export const LIST_ERRORS = {
  entry: (index: number, error: string) => `Entry ${index + 1}: ${error}`,
  empty: "The entry is empty",
} as const;

/**
 * Codec of a list, built from the codec of its entries. An empty list means
 * unset. An empty entry is invalid, because no field could write it back.
 *
 * @param separator Between the entries in the text of an invalid stored list
 */
export function listCodec<TValue>(
  entryCodec: PropertyCodec<TValue>,
  separator: string,
): PropertyCodec<readonly TValue[]> {
  return {
    parse(raw) {
      const values: TValue[] = [];
      for (const [index, entry] of toEntries(raw).entries()) {
        const parsed = entryCodec.parse(entry);
        if (!parsed.ok || parsed.value === null) {
          const error = parsed.ok ? LIST_ERRORS.empty : parsed.error;
          return { ok: false, error: LIST_ERRORS.entry(index, error) };
        }
        values.push(parsed.value);
      }
      return { ok: true, value: values.length > 0 ? values : null };
    },
    serialize: (values) =>
      values === null || values.length === 0
        ? null
        : // An entry of a list is never `null`, and here never a list.
          values.map((value) => entryCodec.serialize(value) as string),
    isSame: (a, b) =>
      a.length === b.length && a.every((value, index) => value === b[index]),
    toText: (raw) =>
      toEntries(raw)
        .map((entry) => String(entry ?? ""))
        .join(separator),
  };
}
