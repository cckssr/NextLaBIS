"use client";

import { Anchor, TextInput, VisuallyHidden } from "@mantine/core";
import { IconExternalLink } from "@tabler/icons-react";
import { useId, useState, type ChangeEvent } from "react";

import { parseHyperlinkInput } from "../../lib/properties/hyperlink";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldShellProps } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { propertyInputProps } from "./propertyFieldIds";

export type HyperlinkPropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `HYPERLINK` properties. Accepts `http://` and `https://` links.
 * View mode shows the full URL as a link that opens in a new tab; a stored
 * value that is not a valid link is shown as plain text with its error,
 * never as a link.
 *
 * Parse with `hyperlinkCodec`. Same draft/blur behaviour as the numeric
 * fields: valid text goes to `onChange` at once, an error shows from the
 * first blur on.
 */
export function HyperlinkPropertyField({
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
}: HyperlinkPropertyFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `${code}-${generatedId}`;

  const [draft, setDraft] = useState(() => invalidValue ?? value ?? "");
  const [syncedValue, setSyncedValue] = useState(value);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // Outside change: adjust state while rendering (no effect needed).
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value ?? "");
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
    onChange?.(next);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const text = event.currentTarget.value;
    setDraft(text);
    const result = parseHyperlinkInput(text);
    if (!result.ok) {
      reportError(result.error);
      return;
    }
    reportError(null);
    commit(result.value);
  }

  function handleBlur() {
    setTouched(true);
    const result = parseHyperlinkInput(draft);
    if (result.ok) {
      reportError(null);
      commit(result.value);
      setDraft(result.value ?? "");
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
      value === null ? (
        invalidValue
      ) : (
        <Anchor
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
          style={{ overflowWrap: "anywhere" }}
        >
          {value}
          <IconExternalLink
            size={12}
            aria-hidden
            style={{ marginInlineStart: 4, verticalAlign: "-1px" }}
          />
          <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
        </Anchor>
      ),
    error,
  };

  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput
        {...propertyInputProps(inputId, { hint, error: shownError, mandatory })}
        name={code}
        value={draft}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={onFocus}
        placeholder={placeholder ?? "https://example.org/protocol"}
        type="url"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
      />
    </PropertyFieldShell>
  );
}
