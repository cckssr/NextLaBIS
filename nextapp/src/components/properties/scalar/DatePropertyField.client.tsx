"use client";

import { TextInput } from "@mantine/core";

import { PropertyDatePopover } from "./PropertyDatePopover.client";
import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useDateTimePropertyField } from "./useDateTimePropertyField";

/** A calendar date as `"YYYY-MM-DD"`; parse with `dateCodec`. */
export type DatePropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `DATE` properties: a calendar date without time or zone. Typing
 * accepts `2026-02-12` and `12.02.2026`; the calendar button picks a date.
 * View mode shows the date in the display locale ("Feb 12, 2026",
 * "12.02.2026"); the input stays ISO.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * DATE and TIMESTAMP.
 */
export function DatePropertyField(props: DatePropertyFieldProps) {
  const { shellProps, inputProps, calendarDate, handlePick } =
    useDateTimePropertyField(props, "date");
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput
        {...inputProps}
        rightSection={
          <PropertyDatePopover value={calendarDate} onPick={handlePick} />
        }
      />
    </PropertyFieldShell>
  );
}
