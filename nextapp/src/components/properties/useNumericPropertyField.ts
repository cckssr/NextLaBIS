import { useId, useState, type ChangeEvent } from "react";

import {
  formatNumberForDisplay,
  formatNumberForInput,
  parseNumberInput,
} from "../../lib/properties/numberFormat";
import type { PropertyFieldShellProps } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";

interface NumericOptions {
  integer: boolean;
  placeholder: string;
}

/**
 * Shared state of INTEGER and REAL fields.
 *
 * The input holds its own text (the draft), because many texts are not
 * numbers yet ("1.", "1e", "-"). Each change is parsed: a valid number goes
 * to `onChange` (`null` for an empty input); an invalid text does not, and
 * `onValidationChange` reports the error instead. The error shows from the
 * first blur on ("reward early, punish late"). On blur a valid draft is
 * committed and rewritten in machine format, so "1,5" visibly becomes "1.5"
 * and a corrected stored value (`invalidValue`) is saved even if the user
 * only left the field. A `value` changed from outside (e.g. a form reset)
 * replaces the draft.
 */
export function useNumericPropertyField(
  props: PropertyFieldProps<number>,
  options: NumericOptions,
) {
  const {
    code,
    label,
    description,
    value,
    onChange,
    onFocus,
    onBlur,
    onValidationChange,
    mode = "view",
    mandatory = false,
    readOnly = false,
    error,
    hint,
    invalidValue,
    placeholder,
    id,
  } = props;
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;
  const parseOptions = { integer: options.integer };

  const [draft, setDraft] = useState(
    () => invalidValue ?? (value === null ? "" : formatNumberForInput(value)),
  );
  const [syncedValue, setSyncedValue] = useState(value);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // Outside change: adjust state while rendering (no effect needed).
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value === null ? "" : formatNumberForInput(value));
    setFieldError(null);
  }

  function reportError(next: string | null) {
    if (next === fieldError) return;
    setFieldError(next);
    onValidationChange?.(next);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const text = event.currentTarget.value;
    setDraft(text);
    const result = parseNumberInput(text, parseOptions);
    if (!result.ok) {
      reportError(result.error);
      return;
    }
    reportError(null);
    commit(result.value);
  }

  function commit(next: number | null) {
    if (next === syncedValue) return;
    setSyncedValue(next);
    onChange?.(next);
  }

  function handleBlur() {
    setTouched(true);
    const result = parseNumberInput(draft, parseOptions);
    if (result.ok) {
      reportError(null);
      // Also commits a corrected stored value nobody typed into.
      commit(result.value);
      if (result.value !== null) setDraft(formatNumberForInput(result.value));
    } else {
      reportError(result.error);
    }
    onBlur?.();
  }

  const shownError = (touched && fieldError) || error;

  const shellProps: PropertyFieldShellProps = {
    inputId,
    label,
    description,
    mandatory,
    mode,
    readOnly,
    isEmpty: value === null && invalidValue === undefined,
    viewValue:
      invalidValue ?? (value === null ? undefined : formatNumberForDisplay(value)),
    error,
  };

  const inputProps = {
    ...propertyInputProps(inputId, { hint, error: shownError, mandatory }),
    name: code,
    value: draft,
    onChange: handleChange,
    onBlur: handleBlur,
    onFocus,
    placeholder: placeholder ?? options.placeholder,
    // Text keyboard on purpose: numeric keypads lack "-" and "e" on iOS.
    autoComplete: "off",
    spellCheck: false,
    styles: { input: { fontVariantNumeric: "tabular-nums" } },
  };

  return { shellProps, inputProps };
}
