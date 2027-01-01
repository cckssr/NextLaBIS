import { useState, type ChangeEvent, type ReactNode } from "react";

import { useDisplayLocale } from "@/lib/properties/format/displayLocaleContext";
import { isSameTypedValue } from "@/lib/properties/form/fieldState";
import type { PropertyParseResult } from "@/lib/properties/model";
import { afterPointerPress } from "./afterPointerPress";
import type { PropertyFieldShellProps } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";
import { usePropertyShellProps } from "./usePropertyShellProps";

/** What a typed input field tells the shared draft hook about its type. */
export interface DraftFieldConfig<TValue> {
  /** Parses the input text. */
  parse(text: string): PropertyParseResult<TValue>;
  /** Input text of a value in its canonical form. */
  format(value: TValue, locale: string): string;
  /** View-mode content of a value. */
  display(value: TValue, locale: string): ReactNode;
  /** Default placeholder, an example value (`e.g. …`). */
  placeholder(locale: string): string;
  /**
   * Text the shell's copy button copies in view mode: the stored value
   * (decision 31). Omit it for fields with their own copy button.
   */
  toCopyText?(value: TValue): string;
  /** Equality of values that are no primitives, as in the codec. */
  isSame?(a: TValue, b: TValue): boolean;
}

/**
 * Shared state of every field with a typed text input (INTEGER, REAL,
 * HYPERLINK, DATE, TIMESTAMP, XML, JSON; decision 28 in
 * "Properties/Introduction").
 *
 * The input holds its own text (the draft), because many texts are not
 * values yet ("1.", "1e", "2026-02-"). Each change is parsed: a valid text
 * goes to `onChange` (`null` for an empty input); an invalid text does not,
 * and `onValidationChange` reports the error instead. The error shows from
 * the first blur on, then updates while typing ("reward early, punish
 * late"). On blur an edited draft that is valid is rewritten in canonical
 * form. Leaving the field without an edit does nothing: an invalid stored
 * value (`invalidValue`) stays as stored, even if its text would parse here.
 * A `value` changed from outside (e.g. a form reset) replaces the draft; a
 * switch of the display locale or time zone after hydration rewrites an
 * untouched draft.
 */
export function useDraftPropertyField<TValue>(
  props: PropertyFieldProps<TValue>,
  config: DraftFieldConfig<TValue>,
) {
  const {
    code,
    value,
    onChange,
    onFocus,
    onBlur,
    onValidationChange,
    onInvalidInput,
    mandatory = false,
    error,
    hint,
    invalidValue,
    placeholder,
  } = props;
  const commonShellProps = usePropertyShellProps(props);
  const locale = useDisplayLocale();
  const toText = (next: TValue | null, inLocale: string) =>
    next === null ? "" : config.format(next, inLocale);

  const [draft, setDraft] = useState(
    () => invalidValue ?? toText(value, locale),
  );
  const [syncedValue, setSyncedValue] = useState(value);
  // Canonical text of `value`, to notice when it is written differently.
  const valueText = toText(value, locale);
  const [syncedText, setSyncedText] = useState(valueText);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  // The user changed the text since the last blur.
  const [edited, setEdited] = useState(false);
  // The invalid stored value is still in place.
  const [storedInvalid, setStoredInvalid] = useState(
    invalidValue !== undefined,
  );

  // Outside change: adjust state while rendering (no effect needed).
  if (!isSameTypedValue(config, value, syncedValue)) {
    setSyncedValue(value);
    setDraft(valueText);
    setFieldError(null);
    setEdited(false);
  }

  // The locale or time zone switches after hydration (the server renders
  // en-US and UTC): rewrite an untouched draft; text the user is typing stays.
  if (valueText !== syncedText) {
    setSyncedText(valueText);
    if (value !== null && !edited && draft === syncedText) setDraft(valueText);
  }

  function reportError(next: string | null) {
    if (next === fieldError) return;
    setFieldError(next);
    onValidationChange?.(next);
  }

  function commit(next: TValue | null) {
    // Clearing an invalid stored value is a change, although `value` was
    // already `null`.
    if (isSameTypedValue(config, next, syncedValue) && !storedInvalid) return;
    setStoredInvalid(false);
    setSyncedValue(next);
    onChange?.(next);
  }

  /** Applies text the user typed or inserted, like a change event. */
  function setText(text: string) {
    setDraft(text);
    setEdited(true);
    const result = config.parse(text);
    if (!result.ok) {
      reportError(result.error);
      onInvalidInput?.(text);
      return;
    }
    reportError(null);
    commit(result.value);
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    setText(event.currentTarget.value);
  }

  function handleBlur() {
    afterPointerPress(() => setTouched(true));
    if (edited) {
      setEdited(false);
      // Value and error were already reported while typing.
      const result = config.parse(draft);
      if (result.ok) setDraft(toText(result.value, locale));
    }
    onBlur?.();
  }

  /** Sets a value that is valid by construction, e.g. a calendar pick. */
  function setValue(next: TValue | null) {
    setDraft(toText(next, locale));
    reportError(null);
    commit(next);
  }

  const shownError = (touched && fieldError) || error;

  const shellProps: PropertyFieldShellProps = {
    ...commonShellProps,
    viewValue:
      invalidValue ??
      (value === null ? undefined : config.display(value, locale)),
    copyText:
      invalidValue === undefined && value !== null
        ? config.toCopyText?.(value)
        : undefined,
  };

  const inputProps = {
    ...propertyInputProps(commonShellProps.inputId, {
      hint,
      error: shownError,
      mandatory,
    }),
    name: code,
    value: draft,
    onChange: handleChange,
    onBlur: handleBlur,
    onFocus,
    placeholder: placeholder ?? config.placeholder(locale),
    autoComplete: "off",
    spellCheck: false,
  };

  return {
    shellProps,
    inputProps,
    locale,
    syncedValue,
    setValue,
    setText,
    draft,
  };
}
