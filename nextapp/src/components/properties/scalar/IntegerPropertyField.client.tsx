"use client";

import { TextInput } from "@mantine/core";

import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useNumericPropertyField } from "./useNumericPropertyField";

export type IntegerPropertyFieldProps = PropertyFieldProps<number>;

/**
 * Field for `INTEGER` properties. Accepts digit groups with spaces
 * ("1 000"), a typeset minus ("−20") and whole numbers written with a
 * decimal or exponent ("4.0", "1e3"). View mode groups thousands with
 * narrow spaces from five digits on.
 *
 * Parse with `integerCodec`; values beyond 2^53 lose precision (documented,
 * not handled).
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * INTEGER and REAL.
 */
export function IntegerPropertyField(props: IntegerPropertyFieldProps) {
  const { shellProps, inputProps } = useNumericPropertyField(props, {
    integer: true,
    placeholder: "e.g. 42",
  });
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput {...inputProps} />
    </PropertyFieldShell>
  );
}
