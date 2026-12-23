import { useId, useState, type ChangeEvent, type ReactNode } from "react";

import { useDisplayLocale } from "../../../lib/properties/displayLocaleContext";
import type { PropertyParseResult } from "../../../lib/properties/model";
import type { PropertyFieldShellProps } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";

/** What a typed input field tells the shared draft hook about its type. */
export interface DraftFieldConfig<TValue> {
  /**
   * Parses the input text. `lastValue` is the last value that was set (also
   * after clearing), e.g. so a timestamp keeps its offset.
   */
  parse(text: string, lastValue: TValue | null): PropertyParseResult<TValue>;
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
 * display locale switch after hydration rewrites an untouched draft.
 */
export function useDraftPropertyField<TValue>(
  props: PropertyFieldProps<TValue>,
  config: DraftFieldConfig<TValue>,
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
    onInvalidInput,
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
  const locale = useDisplayLocale();
  const toText = (next: TValue | null, inLocale: string) =>
    next === null ? "" : config.format(next, inLocale);

  const [draft, setDraft] = useState(
    () => invalidValue ?? toText(value, locale),
  );
  const [syncedValue, setSyncedValue] = useState(value);
  // Last value that was set, so clearing and retyping can reuse parts of it.
  const [lastValue, setLastValue] = useState(value);
  const [syncedLocale, setSyncedLocale] = useState(locale);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  // The user changed the text since the last blur.
  const [edited, setEdited] = useState(false);
  // The invalid stored value is still in place.
  const [storedInvalid, setStoredInvalid] = useState(
    invalidValue !== undefined,
  );

  // Outside change: adjust state while rendering (no effect needed).
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== null) setLastValue(value);
    setDraft(toText(value, locale));
    setFieldError(null);
    setEdited(false);
  }

  // Locale switch after hydration (server renders en-US): rewrite an
  // untouched draft in the new locale; text the user is typing stays.
  if (locale !== syncedLocale) {
    setSyncedLocale(locale);
    if (value !== null && draft === toText(value, syncedLocale)) {
      setDraft(toText(value, locale));
    }
  }

  function reportError(next: string | null) {
    if (next === fieldError) return;
    setFieldError(next);
    onValidationChange?.(next);
  }

  function commit(next: TValue | null) {
    // Clearing an invalid stored value is a change, although `value` was
    // already `null`.
    if (next === syncedValue && !storedInvalid) return;
    setStoredInvalid(false);
    setSyncedValue(next);
    if (next !== null) setLastValue(next);
    onChange?.(next);
  }

  /** Applies text the user typed or inserted, like a change event. */
  function setText(text: string) {
    setDraft(text);
    setEdited(true);
    const result = config.parse(text, lastValue);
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
    setTouched(true);
    if (edited) {
      setEdited(false);
      // Value and error were already reported while typing.
      const result = config.parse(draft, lastValue);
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
    inputId,
    label,
    description,
    mandatory,
    mode,
    readOnly,
    isEmpty: value === null && invalidValue === undefined,
    viewValue:
      invalidValue ??
      (value === null ? undefined : config.display(value, locale)),
    error,
    copyText:
      invalidValue === undefined && value !== null
        ? config.toCopyText?.(value)
        : undefined,
  };

  const inputProps = {
    ...propertyInputProps(inputId, { hint, error: shownError, mandatory }),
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
