import { useId, useRef, useState, type KeyboardEvent } from "react";

import { formatBooleanForDisplay } from "../../../lib/properties/codecs/booleanCodecs";
import type { PropertyFieldShellProps } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { propertyFieldIds } from "../base/propertyFieldIds";

/**
 * State of `BooleanPropertyField`, kept apart from its markup.
 *
 * Three states: `true`, `false` and unset (`null`); openBIS keeps "unset"
 * (property absent) apart from `false`. A click toggles: unset → Yes →
 * No → Yes … A click never returns to unset; the clear button does, and so
 * do Delete and Backspace on the control.
 *
 * A stored value that does not parse (`invalidValue`, e.g. "yes") starts as
 * unset with its error shown right away, since there is no draft text to
 * correct: the user picks Yes or No, or clears it explicitly. Either
 * replaces the stored value; leaving it alone keeps it (decision 25). The
 * input can never be invalid itself, so `onValidationChange` is not used.
 */
export function useBooleanPropertyField(props: PropertyFieldProps<boolean>) {
  const {
    code,
    label,
    description,
    value,
    onChange,
    onFocus,
    onBlur,
    mode = "view",
    mandatory = false,
    readOnly = false,
    error,
    hint,
    invalidValue,
    id,
  } = props;
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;
  const ids = propertyFieldIds(inputId);
  const inputRef = useRef<HTMLInputElement>(null);

  // The invalid stored value stays until the user decides.
  const [pendingInvalid, setPendingInvalid] = useState(invalidValue);
  const [syncedInvalid, setSyncedInvalid] = useState(invalidValue);
  if (invalidValue !== syncedInvalid) {
    setSyncedInvalid(invalidValue);
    setPendingInvalid(invalidValue);
  }
  const storedInvalid = pendingInvalid !== undefined && value === null;

  function set(next: boolean | null) {
    const wasInvalid = storedInvalid;
    setPendingInvalid(undefined);
    // Clearing an invalid stored value is a change, although `value` was
    // already `null`: the form must write the property as unset.
    if (next !== value || wasInvalid) onChange?.(next);
  }

  function toggle() {
    set(value === null ? true : !value);
  }

  function clear() {
    set(null);
    // The clear button disappears; keep focus on the control.
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      if (value !== null || storedInvalid) clear();
    }
  }

  // `error` usually already carries the codec's message (`rawToFieldState`).
  const shownError =
    error ?? (storedInvalid ? invalidValueError(pendingInvalid) : undefined);
  const describedBy =
    [shownError ? ids.error : hint ? ids.hint : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  const shellProps: PropertyFieldShellProps = {
    inputId,
    label,
    description,
    mandatory,
    mode,
    readOnly,
    isEmpty: value === null && invalidValue === undefined,
    viewValue:
      invalidValue ??
      (value === null ? undefined : formatBooleanForDisplay(value)),
    error,
    copyText:
      invalidValue === undefined && value !== null ? String(value) : undefined,
  };

  return {
    ids,
    inputId,
    inputRef,
    shellProps,
    stateText: formatBooleanForDisplay(value),
    canClear: value !== null || storedInvalid,
    shownError,
    hint: shownError ? undefined : hint,
    toggle,
    clear,
    /** Props for the native checkbox input under the chip. */
    inputProps: {
      id: inputId,
      name: code,
      ref: inputRef,
      checked: value === true,
      // `indeterminate` makes screen readers announce "mixed" for unset.
      indeterminate: value === null,
      onChange: toggle,
      onKeyDown: handleKeyDown,
      onFocus,
      onBlur,
      "aria-describedby": describedBy,
      "aria-invalid": shownError ? true : undefined,
      "aria-required": mandatory || undefined,
    },
  };
}

function invalidValueError(raw: string | undefined) {
  return `Stored value "${raw}" is not Yes or No. Choose one, or clear it.`;
}
