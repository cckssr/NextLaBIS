"use client";

import { TextInput } from "@mantine/core";

import { PropertyDatePopover } from "./PropertyDatePopover.client";
import { PropertyFieldShell } from "./PropertyFieldShell";
import type { PropertyFieldProps } from "./PropertyFieldProps";
import { useDateTimePropertyField } from "./useDateTimePropertyField";

/** A calendar date as `"YYYY-MM-DD"`; parse with `dateCodec`. */
export type DatePropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `DATE` properties: a calendar date without time or zone. Typing
 * accepts `2026-02-12` and `12.02.2026`; the calendar button picks a date.
 * View mode shows `2026-02-12` (ISO 8601: unambiguous, the same in every
 * locale and on server and client).
 */
export function DatePropertyField(props: DatePropertyFieldProps) {
  const { shellProps, inputProps, calendarDate, handlePick } =
    useDateTimePropertyField(props, "date");
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput
        {...inputProps}
        rightSection={<PropertyDatePopover value={calendarDate} onPick={handlePick} />}
      />
    </PropertyFieldShell>
  );
}
