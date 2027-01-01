"use client";

import { ActionIcon, Tooltip } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface SettingHintProps {
  /** What the hint is about. */
  label: string;
  children: ReactNode;
}

/** Info icon that says how to use a setting, on hover, focus, and touch. */
export function SettingHint({ label, children }: SettingHintProps) {
  return (
    <Tooltip
      label={children}
      multiline
      w={300}
      withArrow
      events={{ hover: true, focus: true, touch: true }}
    >
      <ActionIcon
        variant="subtle"
        color="gray"
        size="xs"
        aria-label={`About ${label}`}
      >
        <IconInfoCircle size={14} aria-hidden />
      </ActionIcon>
    </Tooltip>
  );
}
