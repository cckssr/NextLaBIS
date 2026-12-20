"use client";

import { TextInput } from "@mantine/core";

import { PropertyDatePopover } from "./PropertyDatePopover.client";
import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useDateTimePropertyField } from "./useDateTimePropertyField";

/** An instant with its offset, `"YYYY-MM-DDTHH:mm:ss±HH:mm"`; see `timestampCodec`. */
export type TimestampPropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `TIMESTAMP` properties: date, time and time-zone offset. Typing
 * accepts `2026-09-30 14:30`, `30.09.2026 14:30:15`, ISO with `T`, and an
 * optional offset (`+02:00`, `+0200`, `Z`). The calendar button changes only
 * the date. The stored offset is kept and shown (`2026-09-30 14:30 +02:00`),
 * not converted to the browser's zone. View mode shows it in the display
 * locale ("Sep 30, 2026, 2:30 PM +02:00"); the input stays ISO.
 *
 * Decisions: Storybook page "Properties/Introduction", section
 * DATE and TIMESTAMP.
 */
export function TimestampPropertyField(props: TimestampPropertyFieldProps) {
  const { shellProps, inputProps, calendarDate, handlePick } =
    useDateTimePropertyField(props, "timestamp");
  return (
    <PropertyFieldShell {...shellProps}>
      <TextInput
        {...inputProps}
        rightSection={<PropertyDatePopover value={calendarDate} onPick={handlePick} />}
      />
    </PropertyFieldShell>
  );
}
