import { getPropertyCodec } from "./codecs/codecRegistry";
import { rawToFieldState } from "./form/fieldState";
import type { InvalidStoredValue } from "./form/formValues";
import { getEntryType } from "./listProperty";
import type { PropertyTypeDefinition } from "./model";

/** One value of a multi-value property while it is edited. */
export interface RepeatedEntry {
  /** Typed value; `null` if the input is empty or does not parse. */
  value: unknown;
  /** Text that does not parse, and why. */
  invalid?: InvalidStoredValue;
}

const isTextLines = ({ dataType }: PropertyTypeDefinition) =>
  dataType === "ARRAY_STRING" || dataType === "ARRAY_TIMESTAMP";

/** Between entries, as the codec of the list writes them. */
const separatorOf = (entryType: PropertyTypeDefinition) =>
  isTextLines(entryType) ? /\n\s*\n/ : "\n";

/**
 * The entries behind the value of a multi-value field.
 *
 * @param entryType Type of a single entry
 * @param text Text of a list with a wrong entry (`toEntriesText`, or `toText`
 *   of the codec for a stored list); wins over `value`
 */
export function readRepeatedEntries(
  entryType: PropertyTypeDefinition,
  value: readonly unknown[] | null,
  text?: string,
): RepeatedEntry[] {
  if (text === undefined)
    return (value ?? []).map((entry) => ({ value: entry }));
  const codec = getPropertyCodec(entryType);
  if (!codec) return [];
  return text.split(separatorOf(entryType)).map((entryText) => {
    const raw = getEntryType(entryType)
      ? entryText
          .split(isTextLines(entryType) ? "\n" : ";")
          .map((s) => s.trim())
      : entryText;
    const field = rawToFieldState(codec, raw);
    return field.invalidValue === undefined
      ? { value: field.value }
      : { value: null, invalid: { text: entryText, error: field.error ?? "" } };
  });
}

/** Text of entries that `readRepeatedEntries` reads again. */
export function toEntriesText(
  entryType: PropertyTypeDefinition,
  entries: readonly RepeatedEntry[],
): string {
  const codec = getPropertyCodec(entryType);
  return entries
    .map(({ value, invalid }) => {
      // An empty line would separate two arrays.
      if (invalid) return invalid.text.replace(/\n\s*\n/g, "\n").trim();
      const raw = codec?.serialize(value) ?? null;
      return codec?.toText?.(raw) ?? String(raw ?? "");
    })
    .filter((text) => text !== "")
    .join(isTextLines(entryType) ? "\n\n" : "\n");
}
