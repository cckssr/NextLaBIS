import { isSameTypedValue } from "../form/fieldState";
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
        : // An entry is never `null`. It is a list only in a list of arrays.
          values.map((value) => entryCodec.serialize(value) as string),
    isSame: (a, b) =>
      a.length === b.length &&
      a.every((value, index) => isSameTypedValue(entryCodec, value, b[index])),
    toText: (raw) =>
      toEntries(raw)
        .map((entry) => entryCodec.toText?.(entry) ?? String(entry ?? ""))
        .join(separator),
  };
}

/**
 * Codec of several references. openBIS keeps neither their order nor
 * duplicates, so a new order is no change.
 */
export function setCodec(
  entryCodec: PropertyCodec<string>,
  separator: string,
): PropertyCodec<readonly string[]> {
  return {
    ...listCodec(entryCodec, separator),
    isSame: (a, b) => {
      const [inA, inB] = [new Set(a), new Set(b)];
      return inA.size === inB.size && a.every((entry) => inB.has(entry));
    },
  };
}
