import type { InputWrapperProps } from "@mantine/core";
import type { ReactNode } from "react";

const INPUT_WRAPPER_ORDER: InputWrapperProps["inputWrapperOrder"] = [
  "label",
  "input",
  "description",
  "error",
];

/** Element ids `PropertyFieldShell` derives from the input id. */
export function propertyFieldIds(inputId: string) {
  return {
    label: `${inputId}-label`,
    hint: `${inputId}-hint`,
    error: `${inputId}-error`,
  };
}

/**
 * Props for the Mantine input inside `PropertyFieldShell` (edit mode).
 *
 * The shell renders the label; the input renders the hint and the error
 * through Mantine's own wrapper, because only that wrapper wires `id`,
 * `aria-describedby` and `aria-invalid` correctly (Mantine replaces any
 * `aria-describedby` passed in). The error replaces the hint.
 *
 * `aria-required` instead of `required`: no native browser validation
 * bubble; mandatory checks are form-level.
 */
export function propertyInputProps(
  inputId: string,
  parts: { hint?: ReactNode; error?: ReactNode; mandatory?: boolean },
) {
  return {
    id: inputId,
    description: parts.error ? undefined : parts.hint,
    error: parts.error || undefined,
    inputWrapperOrder: INPUT_WRAPPER_ORDER,
    "aria-required": parts.mandatory || undefined,
  };
}
