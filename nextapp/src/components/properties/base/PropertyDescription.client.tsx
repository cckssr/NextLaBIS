"use client";

import { ActionIcon, Tooltip } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import { useRef } from "react";

import classes from "./PropertyFieldShell.module.css";
import { useDescriptionOnTab } from "./useDescriptionOnTab";

export interface PropertyDescriptionProps {
  /** Label of the field. */
  label: string;
  description: string;
  /**
   * Id of the input. With it, the Tab key skips the icon, and the description
   * opens when Tab reaches the field. Without it, the icon is a stop itself.
   */
  inputId?: string;
}

/**
 * Info icon with the description of a property in a tooltip, on hover and
 * touch, and with the keyboard as soon as it is in the field. Part of
 * [PropertyFieldShell](?path=/docs/properties-building-blocks-propertyfieldshell--docs).
 *
 * Client Component: listens to the keyboard.
 */
export function PropertyDescription({
  label,
  description,
  inputId,
}: PropertyDescriptionProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const isInField = useDescriptionOnTab({ ref, inputId, description });

  return (
    <Tooltip
      label={description}
      multiline
      w={280}
      withArrow
      events={{ hover: true, focus: true, touch: true }}
      // `undefined` leaves it to the events.
      opened={isInField || undefined}
    >
      <ActionIcon
        ref={ref}
        variant="subtle"
        color="gray"
        size="xs"
        aria-label={`About ${label}`}
        className={classes.info}
        tabIndex={inputId === undefined ? undefined : -1}
      >
        <IconInfoCircle size={14} aria-hidden />
      </ActionIcon>
    </Tooltip>
  );
}
