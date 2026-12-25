"use client";

import { TextInput } from "@mantine/core";

import {
  formatNumberForDisplay,
  parseNumberInput,
} from "../../../lib/properties/format/numberFormat";
import { realCodec } from "../../../lib/properties/codecs/numericCodecs";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { useNumericPropertyField } from "./useNumericPropertyField";

export type RealPropertyFieldProps = PropertyFieldProps<number>;

/**
 * Field for `REAL` properties. Accepts "." or "," as decimal separator,
 * spaces between digit groups, and powers of ten (`1.5e-3`, `1.5×10^-3`,
 * or `1.5 × 10⁻³` as copied from view mode). View mode never rounds; it
 * shows very small or large values as powers of ten.
 *
 * Parse with `realCodec`.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * INTEGER and REAL.
 */
export function RealPropertyField(props: RealPropertyFieldProps) {
  const { shellProps, inputProps } = useNumericPropertyField(props, {
    codec: realCodec,
    parse: parseNumberInput,
    display: formatNumberForDisplay,
    placeholder: "e.g. 1.5e-3",
  });
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput {...inputProps} />
    </PropertyFieldShell>
  );
}
