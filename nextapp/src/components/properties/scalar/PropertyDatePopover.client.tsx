"use client";

import { ActionIcon, Popover } from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import { IconCalendar } from "@tabler/icons-react";
import { useState } from "react";

import classes from "./PropertyDatePopover.module.css";

/** Names of the arrow buttons in the calendar, which show only an icon. */
const CALENDAR_LABELS = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  previousDecade: "Previous decade",
  nextDecade: "Next decade",
};

export interface PropertyDatePopoverProps {
  /** Selected date, `YYYY-MM-DD`; `null` opens at the current month. */
  value: string | null;
  /** Called with the picked date, `YYYY-MM-DD`. */
  onPick: (date: string) => void;
  /** Accessible name of the button, e.g. "Pick a date". */
  label?: string;
  /** Inside another popover, which a click elsewhere would close. */
  isNested?: boolean;
}

/**
 * Calendar button for the date inputs of DATE and TIMESTAMP fields. Typing
 * stays the primary way to enter a date (it is faster and works with the
 * keyboard); the calendar helps with weekdays and near dates.
 */
export function PropertyDatePopover({
  value,
  onPick,
  label = "Pick a date",
  isNested = false,
}: PropertyDatePopoverProps) {
  const [opened, setOpened] = useState(false);
  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      withArrow
      trapFocus
      withinPortal={!isNested}
      returnFocus={isNested}
    >
      {/* Button inside the date input. */}
      <Popover.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label={label}
          onClick={() => setOpened((o) => !o)}
        >
          <IconCalendar size={16} aria-hidden />
        </ActionIcon>
      </Popover.Target>
      {/* Calendar; closes after a pick. */}
      <Popover.Dropdown>
        <DatePicker
          classNames={{ day: classes.day }}
          ariaLabels={CALENDAR_LABELS}
          value={value}
          defaultDate={value ?? undefined}
          onChange={(date) => {
            if (date) onPick(date);
            setOpened(false);
          }}
        />
      </Popover.Dropdown>
    </Popover>
  );
}
