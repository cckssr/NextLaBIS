import {
  formatDateForDisplay,
  formatTimestamp,
  formatTimestampForDisplay,
  parseDateText,
  parseTimestampText,
  timestampDatePart,
  timestampOffset,
  withDatePart,
} from "../../../lib/properties/dateTime";
import { dateCodec, timestampCodec } from "../../../lib/properties/dateTimeCodecs";
import type {
  PropertyCodec,
  PropertyParseResult,
} from "../../../lib/properties/model";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useDraftPropertyField } from "../shared/useDraftPropertyField";

export type DateTimeKind = "date" | "timestamp";

interface KindConfig {
  parse(text: string, currentValue: string | null): PropertyParseResult<string>;
  format(value: string): string;
  /** View-mode text in the display locale. */
  display(value: string, locale: string): string;
  placeholder: string;
  /** Codec of the data type; copy copies its stored form (decision 31). */
  codec: PropertyCodec<string>;
  /** Date part of a value, for the calendar. */
  datePart(value: string | null): string | null;
  /** The value after a calendar pick. */
  pick(value: string | null, date: string): string;
}

const KINDS: Record<DateTimeKind, KindConfig> = {
  date: {
    parse: (text) => parseDateText(text),
    format: (value) => value,
    display: formatDateForDisplay,
    placeholder: "e.g. 2026-02-12",
    codec: dateCodec,
    datePart: (value) => value,
    pick: (_value, date) => date,
  },
  timestamp: {
    parse: (text, current) =>
      parseTimestampText(text, timestampOffset(current)),
    format: formatTimestamp,
    display: formatTimestampForDisplay,
    placeholder: "e.g. 2026-09-30 14:30",
    codec: timestampCodec,
    datePart: timestampDatePart,
    pick: withDatePart,
  },
};

/**
 * Shared state of DATE and TIMESTAMP fields, on top of
 * `useDraftPropertyField`: blur rewrites the text in canonical form
 * ("12.02.2026" becomes "2026-02-12"), and the calendar sets a value
 * directly.
 *
 * A typed timestamp without offset keeps the offset of the last value (also
 * after clearing the input), so editing "14:30" in a value stored as +02:00
 * stays +02:00; only a field that never had a value takes the browser's zone.
 */
export function useDateTimePropertyField(
  props: PropertyFieldProps<string>,
  kind: DateTimeKind,
) {
  const config = KINDS[kind];
  const { shellProps, inputProps, syncedValue, setValue } =
    useDraftPropertyField(props, {
      parse: config.parse,
      format: config.format,
      display: config.display,
      placeholder: () => config.placeholder,
      toCopyText: (value) => String(config.codec.serialize(value)),
    });

  return {
    shellProps,
    inputProps: {
      ...inputProps,
      styles: { input: { fontVariantNumeric: "tabular-nums" } },
    },
    /** Date shown in the calendar; follows the draft once it parses. */
    calendarDate: config.datePart(syncedValue),
    /** Calendar pick: a valid value, so the draft and the error reset. */
    handlePick: (date: string) => setValue(config.pick(syncedValue, date)),
  };
}
