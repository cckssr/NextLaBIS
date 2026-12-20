"use client";

import { TextInput } from "@mantine/core";

import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useTextPropertyField } from "./useTextPropertyField";

export type VarcharPropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `VARCHAR` properties: single-line text. Trims the edges,
 * normalizes Unicode (NFC), treats whitespace-only input as unset and turns
 * pasted line breaks into spaces. No default placeholder: an example only
 * helps when it fits the property, so it comes per property.
 *
 * Parse with `varcharCodec`.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * VARCHAR.
 */
export function VarcharPropertyField(props: VarcharPropertyFieldProps) {
  const { shellProps, inputProps } = useTextPropertyField(props);
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput {...inputProps} />
    </PropertyFieldShell>
  );
}
