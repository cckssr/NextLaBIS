import { useId } from "react";

import type { PropertyFieldShellProps } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";

/**
 * The part of the shell props that comes unchanged from the field props, the
 * same for every data type. A field adds only what depends on its value
 * (`isEmpty`, `viewValue`, `copyText`) and overrides what it sets itself,
 * e.g. an `error` of its own. Uses only `useId`, so it works in Server
 * Components as well.
 */
export function usePropertyShellProps<TValue>({
  code,
  label,
  labelHidden,
  description,
  value,
  mode = "view",
  mandatory = false,
  readOnly = false,
  readOnlyReason,
  error,
  invalidValue,
  id,
}: PropertyFieldProps<TValue>) {
  const generatedId = useId();
  return {
    inputId: id ?? `${code}-${generatedId}`,
    label,
    labelHidden,
    description,
    mandatory,
    mode,
    readOnly,
    readOnlyReason,
    isEmpty: value === null && invalidValue === undefined,
    error,
  } satisfies PropertyFieldShellProps;
}
