import { Text } from "@mantine/core";
import { useId } from "react";

import {
  formatMaterialReference,
  type MaterialReference,
} from "../../../lib/properties/codecs/materialCodecs";
import { PROPERTY_LOCK_TEXT } from "../../../lib/properties/form/propertyAccess";
import { PropertyFieldShell } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";

export type MaterialPropertyFieldProps = PropertyFieldProps<MaterialReference>;

/**
 * Field for legacy `MATERIAL` properties. Materials are deprecated in
 * openBIS (not used by the ELN, to be decommissioned), so the field only
 * shows a stored reference, as `CODE (TYPE)`: in edit mode it is always
 * read-only, whatever `readOnly` says. A stored value that does not parse
 * is shown with its error.
 *
 * Parse with `materialCodec`. No state, so it renders in Server and Client
 * Components alike.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * MATERIAL.
 */
export function MaterialPropertyField({
  code,
  label,
  description,
  value,
  mode = "view",
  mandatory = false,
  error,
  invalidValue,
  id,
}: MaterialPropertyFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;

  return (
    <PropertyFieldShell
      inputId={inputId}
      label={label}
      description={description}
      mandatory={mandatory}
      mode={mode}
      readOnly
      readOnlyReason={PROPERTY_LOCK_TEXT.legacy}
      isEmpty={value === null && invalidValue === undefined}
      viewValue={
        invalidValue ??
        (value && (
          <>
            {value.code}{" "}
            <Text component="span" size="sm" c="dimmed">
              ({value.typeCode})
            </Text>
          </>
        ))
      }
      copyText={
        invalidValue === undefined && value
          ? formatMaterialReference(value)
          : undefined
      }
      error={error}
    />
  );
}
