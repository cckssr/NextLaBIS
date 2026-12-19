import { useId, useState, type ChangeEvent } from "react";

import { useDisplayLocale } from "../../lib/properties/displayLocaleContext";
import {
  formatDateForDisplay,
  formatTimestamp,
  formatTimestampForDisplay,
  parseDateText,
  parseTimestampText,
  timestampDatePart,
  timestampOffset,
  withDatePart,
} from "../../lib/properties/dateTime";
import type { PropertyParseResult } from "../../lib/properties/model";
import type { PropertyFieldShellProps } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";

export type DateTimeKind = "date" | "timestamp";

interface KindConfig {
  parse(text: string, currentValue: string | null): PropertyParseResult<string>;
  format(value: string): string;
  /** View-mode text in the display locale. */
  display(value: string, locale: string): string;
  placeholder: string;
  /** Date part of a value, for the calendar. */
  datePart(value: string | null): string | null;
  /** The value after a calendar pick. */
  pick(value: string | null, date: string): string;
}

const KINDS: Record<DateTimeKind, KindConfig> = {
  date: {
    parse: (text) => parseDateText(text),
    format: (value) => value,
    display: formatDateForDisplay,
    placeholder: "e.g. 2026-02-12",
    datePart: (value) => value,
    pick: (_value, date) => date,
  },
  timestamp: {
    parse: (text, current) =>
      parseTimestampText(text, timestampOffset(current)),
    format: formatTimestamp,
    display: formatTimestampForDisplay,
    placeholder: "e.g. 2026-09-30 14:30",
    datePart: timestampDatePart,
    pick: withDatePart,
  },
};

/**
 * Shared state of DATE and TIMESTAMP fields; same draft behaviour as
 * `useNumericPropertyField`: the input holds its own text, a parsable text
 * goes to `onChange`, an unparsable one to `onValidationChange`, the error
 * shows from the first blur on, and a blur rewrites the text in canonical
 * form ("12.02.2026" becomes "2026-02-12").
 *
 * A typed timestamp without offset keeps the offset of the last value (also
 * after clearing the input), so editing "14:30" in a value stored as +02:00
 * stays +02:00; only a field that never had a value takes the browser's zone.
 */
export function useDateTimePropertyField(
  props: PropertyFieldProps<string>,
  kind: DateTimeKind,
) {
  const config = KINDS[kind];
  const locale = useDisplayLocale();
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

  const [draft, setDraft] = useState(
    () => invalidValue ?? (value === null ? "" : config.format(value)),
  );
  const [syncedValue, setSyncedValue] = useState(value);
  // Last value that was set, so clearing and retyping keeps its offset.
  const [lastValue, setLastValue] = useState(value);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // Outside change: adjust state while rendering (no effect needed).
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== null) setLastValue(value);
    setDraft(value === null ? "" : config.format(value));
    setFieldError(null);
  }

  function reportError(next: string | null) {
    if (next === fieldError) return;
    setFieldError(next);
    onValidationChange?.(next);
  }

  function commit(next: string | null) {
    if (next === syncedValue) return;
    setSyncedValue(next);
    if (next !== null) setLastValue(next);
    onChange?.(next);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const text = event.currentTarget.value;
    setDraft(text);
    const result = config.parse(text, lastValue);
    if (!result.ok) {
      reportError(result.error);
      return;
    }
    reportError(null);
    commit(result.value);
  }

  function handleBlur() {
    setTouched(true);
    const result = config.parse(draft, lastValue);
    if (result.ok) {
      reportError(null);
      // Also commits a corrected stored value nobody typed into.
      commit(result.value);
      if (result.value !== null) setDraft(config.format(result.value));
    } else {
      reportError(result.error);
    }
    onBlur?.();
  }

  /** Calendar pick: a valid value, so the draft and the error reset. */
  function handlePick(date: string) {
    const next = config.pick(syncedValue, date);
    setDraft(config.format(next));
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
  };

  const inputProps = {
    ...propertyInputProps(inputId, { hint, error: shownError, mandatory }),
    name: code,
    value: draft,
    onChange: handleChange,
    onBlur: handleBlur,
    onFocus,
    placeholder: placeholder ?? config.placeholder,
    autoComplete: "off",
    spellCheck: false,
    styles: { input: { fontVariantNumeric: "tabular-nums" } },
  };

  return {
    shellProps,
    inputProps,
    /** Date shown in the calendar; follows the draft once it parses. */
    calendarDate: config.datePart(syncedValue),
    handlePick,
  };
}
