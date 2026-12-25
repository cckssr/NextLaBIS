"use client";

import { TextInput } from "@mantine/core";

import {
  formatIntegerForDisplay,
  parseIntegerInput,
} from "../../../lib/properties/format/numberFormat";
import { integerCodec } from "../../../lib/properties/codecs/numericCodecs";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { useNumericPropertyField } from "./useNumericPropertyField";

export type IntegerPropertyFieldProps = PropertyFieldProps<bigint>;

/**
 * Field for `INTEGER` properties. Accepts digit groups with spaces
 * ("1 000"), a typeset minus ("−20") and whole numbers written with a
 * decimal or exponent ("4.0", "1e3"). View mode groups thousands with
 * narrow spaces from five digits on.
 *
 * Parse with `integerCodec`. The value is a `bigint`, so the whole range of
 * openBIS (a Java long) is exact; numbers outside it are an error.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * INTEGER and REAL.
 */
export function IntegerPropertyField(props: IntegerPropertyFieldProps) {
  const { shellProps, inputProps } = useNumericPropertyField(props, {
    codec: integerCodec,
    parse: parseIntegerInput,
    display: formatIntegerForDisplay,
    placeholder: "e.g. 42",
  });
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput {...inputProps} />
    </PropertyFieldShell>
  );
}
