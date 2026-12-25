import {
  formatDateForDisplay,
  formatTimestamp,
  formatTimestampForDisplay,
  parseDateText,
  parseTimestampText,
  timestampDatePart,
  withDatePart,
} from "../../../lib/properties/format/dateTime";
import { useDisplayTimeZone } from "../../../lib/properties/format/displayTimeZoneContext";
import {
  dateCodec,
  timestampCodec,
} from "../../../lib/properties/codecs/dateTimeCodecs";
import type {
  PropertyCodec,
  PropertyParseResult,
} from "../../../lib/properties/model";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { useDraftPropertyField } from "../base/useDraftPropertyField";

export type DateTimeKind = "date" | "timestamp";

/** `timeZone` is the display time zone; a DATE has none and ignores it. */
interface KindConfig {
  parse(text: string, timeZone: string): PropertyParseResult<string>;
  format(value: string, timeZone: string): string;
  /** View-mode text in the display locale. */
  display(value: string, locale: string, timeZone: string): string;
  placeholder: string;
  /** Codec of the data type; copy copies its stored form (decision 31). */
  codec: PropertyCodec<string>;
  /** Date part of a value, for the calendar. */
  datePart(value: string | null, timeZone: string): string | null;
  /** The value after a calendar pick. */
  pick(value: string | null, date: string, timeZone: string): string;
}

const KINDS: Record<DateTimeKind, KindConfig> = {
  date: {
    parse: (text) => parseDateText(text),
    format: (value) => value,
    display: (value, locale) => formatDateForDisplay(value, locale),
    placeholder: "e.g. 2026-02-12",
    codec: dateCodec,
    datePart: (value) => value,
    pick: (_value, date) => date,
  },
  timestamp: {
    parse: parseTimestampText,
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
 * Timestamps are shown and read in the display time zone. A typed offset is
 * respected; on blur the input shows the same instant in the display zone.
 */
export function useDateTimePropertyField(
  props: PropertyFieldProps<string>,
  kind: DateTimeKind,
) {
  const config = KINDS[kind];
  const timeZone = useDisplayTimeZone();
  const { shellProps, inputProps, syncedValue, setValue } =
    useDraftPropertyField(props, {
      parse: (text) => config.parse(text, timeZone),
      format: (value) => config.format(value, timeZone),
      display: (value, locale) => config.display(value, locale, timeZone),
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
    calendarDate: config.datePart(syncedValue, timeZone),
    /** Calendar pick: a valid value, so the draft and the error reset. */
    handlePick: (date: string) =>
      setValue(config.pick(syncedValue, date, timeZone)),
  };
}
