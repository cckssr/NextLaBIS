import {
  formatNumberForDisplay,
  formatNumberForInput,
  parseNumberInput,
} from "../../../lib/properties/numberFormat";
import { integerCodec, realCodec } from "../../../lib/properties/numericCodecs";
import { decimalSeparator } from "../../../lib/properties/displayLocale";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useDraftPropertyField } from "../shared/useDraftPropertyField";

interface NumericOptions {
  integer: boolean;
  /** Example in en-US notation; the decimal separator follows the locale. */
  placeholder: string;
}

/**
 * Shared state of INTEGER and REAL fields, on top of
 * `useDraftPropertyField`. Blur rewrites the input in the display locale's
 * format, so "1.5" becomes "1,5" in de-DE and "1,5" becomes "1.5" in
 * en-US.
 */
export function useNumericPropertyField(
  props: PropertyFieldProps<number>,
  options: NumericOptions,
) {
  const parseOptions = { integer: options.integer };
  const { shellProps, inputProps } = useDraftPropertyField(props, {
    parse: (text) => parseNumberInput(text, parseOptions),
    format: formatNumberForInput,
    toCopyText: (value) =>
      String((options.integer ? integerCodec : realCodec).serialize(value)),
    display: formatNumberForDisplay,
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
