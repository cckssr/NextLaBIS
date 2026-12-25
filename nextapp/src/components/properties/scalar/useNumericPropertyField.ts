import { formatNumberForInput } from "../../../lib/properties/format/numberFormat";
import { decimalSeparator } from "../../../lib/properties/format/displayLocale";
import type {
  PropertyCodec,
  PropertyParseResult,
} from "../../../lib/properties/model";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { useDraftPropertyField } from "../base/useDraftPropertyField";

interface NumericOptions<TValue> {
  /** Codec of the data type; copy copies its stored form (decision 31). */
  codec: PropertyCodec<TValue>;
  parse(text: string): PropertyParseResult<TValue>;
  /** View-mode text in the display locale. */
  display(value: TValue, locale: string): string;
  /** Example in en-US notation; the decimal separator follows the locale. */
  placeholder: string;
}

/**
 * Shared state of INTEGER (`bigint`) and REAL (`number`) fields, on top of
 * `useDraftPropertyField`. Blur rewrites the input in the display locale's
 * format, so "1.5" becomes "1,5" in de-DE and "1,5" becomes "1.5" in
 * en-US.
 */
export function useNumericPropertyField<TValue extends number | bigint>(
  props: PropertyFieldProps<TValue>,
  options: NumericOptions<TValue>,
) {
  const { shellProps, inputProps } = useDraftPropertyField<TValue>(props, {
    parse: options.parse,
    format: formatNumberForInput,
    toCopyText: (value) => String(options.codec.serialize(value)),
    display: options.display,
    placeholder: (locale) =>
      options.placeholder.replace(
        /(\d)\.(\d)/,
        `$1${decimalSeparator(locale)}$2`,
      ),
  });
  return {
    shellProps,
    inputProps: {
      ...inputProps,
      // Text keyboard on purpose: numeric keypads lack "-" and "e" on iOS.
      styles: { input: { fontVariantNumeric: "tabular-nums" } },
    },
  };
}
