import { useId, useState, type ChangeEvent, type ClipboardEvent } from "react";

import {
  normalizeMultilineTextInput,
  normalizeTextInput,
  toSingleLine,
} from "../../../lib/properties/codecs/textCodecs";
import type { PropertyFieldShellProps } from "../base/PropertyFieldShell";
import type { PropertyFieldProps } from "../base/PropertyFieldProps";
import { propertyInputProps } from "../base/propertyFieldIds";

/**
 * Shared state of text fields.
 *
 * The input holds its own text (the draft) and commits the normalized text
 * on every change (`normalizeTextInput`: NFC, trimmed, whitespace-only =
 * `null`), so trailing spaces never reach `onChange` while typing works
 * normally. On blur the draft shows the committed text. Pasted line breaks
 * become spaces (browsers would silently drop them and glue the lines).
 *
 * As in `useDraftPropertyField`, leaving the field without an edit keeps an
 * invalid stored value as stored. A `value` changed from outside replaces the
 * draft.
 *
 * With `multiline` (MULTILINE_VARCHAR) line breaks are kept (CRLF becomes
 * LF), pasted text is inserted as is, and spell check is on, because the
 * value is prose rather than a name or code.
 */
export function useTextPropertyField(
  props: PropertyFieldProps<string>,
  options: { multiline?: boolean } = {},
) {
  const { multiline = false } = options;
  const normalize = multiline
    ? normalizeMultilineTextInput
    : normalizeTextInput;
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
    placeholder,
    id,
  } = props;
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;

  const [draft, setDraft] = useState(() => invalidValue ?? value ?? "");
  const [syncedValue, setSyncedValue] = useState(value);
  const [dirty, setDirty] = useState(false);
  // The invalid stored value is still in place.
  const [storedInvalid, setStoredInvalid] = useState(
    invalidValue !== undefined,
  );

  // Outside change: adjust state while rendering (no effect needed).
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value ?? "");
    setDirty(false);
  }

  function update(text: string) {
    setDraft(text);
    setDirty(true);
    const next = normalize(text);
    // Clearing an invalid stored value is a change, although `value` was
    // already `null`.
    if (next === syncedValue && !storedInvalid) return;
    setStoredInvalid(false);
    setSyncedValue(next);
    onChange?.(next);
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    update(event.currentTarget.value);
  }

  function handlePaste(
    event: ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const pasted = event.clipboardData.getData("text");
    if (multiline || !/[\r\n]/.test(pasted)) return;
    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? draft.length;
    const end = input.selectionEnd ?? start;
    const inserted = toSingleLine(pasted);
    update(draft.slice(0, start) + inserted + draft.slice(end));
    const caret = start + inserted.length;
    requestAnimationFrame(() => input.setSelectionRange(caret, caret));
  }

  function handleBlur() {
    if (dirty) setDraft(normalize(draft) ?? "");
    onBlur?.();
  }

  const shellProps: PropertyFieldShellProps = {
    inputId,
    label,
    description,
    mandatory,
    mode,
    readOnly,
    isEmpty: value === null && invalidValue === undefined,
    viewValue: invalidValue ?? value ?? undefined,
    error,
    copyText: invalidValue === undefined ? (value ?? undefined) : undefined,
  };

  const inputProps = {
    ...propertyInputProps(inputId, { hint, error, mandatory }),
    name: code,
    value: draft,
    onChange: handleChange,
    onPaste: handlePaste,
    onBlur: handleBlur,
    onFocus,
    placeholder,
    // No browser suggestions from other forms. VARCHAR values are mostly
    // names and codes, where spell-check underlines are noise; multi-line
    // text is prose, where they help.
    autoComplete: "off",
    spellCheck: multiline,
  };

  return { shellProps, inputProps };
}
