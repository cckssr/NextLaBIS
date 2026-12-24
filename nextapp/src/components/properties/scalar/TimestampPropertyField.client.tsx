"use client";

import { TextInput } from "@mantine/core";

import { PropertyDatePopover } from "./PropertyDatePopover.client";
import { PropertyFieldShell } from "../shared/PropertyFieldShell";
import type { PropertyFieldProps } from "../shared/PropertyFieldProps";
import { useDateTimePropertyField } from "./useDateTimePropertyField";

/** An instant in UTC, `"YYYY-MM-DDTHH:mm:ss+00:00"`; see `timestampCodec`. */
export type TimestampPropertyFieldProps = PropertyFieldProps<string>;

/**
 * Field for `TIMESTAMP` properties: date, time and time-zone offset. Typing
 * accepts `2026-09-30 14:30`, `30.09.2026 14:30:15`, ISO with `T`, and an
 * optional offset (`+02:00`, `+0200`, `Z`). The field shows the time in the
 * browser's time zone, always with the offset (`2026-09-30 14:30 +02:00`),
 * and reads a time typed without one in that zone, at the typed date. The
 * calendar button changes only the date. View mode follows the display locale
 * ("Sep 30, 2026, 2:30 PM +02:00"); the input stays ISO.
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
        rightSection={
          <PropertyDatePopover value={calendarDate} onPick={handlePick} />
        }
      />
    </PropertyFieldShell>
  );
}
