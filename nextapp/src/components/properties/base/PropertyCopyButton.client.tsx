"use client";

import { ActionIcon, CopyButton, Tooltip } from "@mantine/core";
import { IconCheck, IconCopy } from "@tabler/icons-react";

export interface PropertyCopyButtonProps {
  /** The text to copy, in full. Empty or `null` disables the button. */
  value: string | null | undefined;
  /** Accessible name, e.g. `Copy JSON`. @default "Copy" */
  label?: string;
}

/** How long the button shows "Copied" after a click, in ms. */
const COPIED_TIMEOUT = 1500;

/**
 * Copies a property's whole value to the clipboard, for fields whose value
 * is a document (JSON, XML), where selecting all of it by hand is tedious.
 * Sits in the top-right corner of the input (edit) or of the value (view).
 * Shows a check mark and "Copied" for a moment after a click.
 */
export function PropertyCopyButton({
  value,
  label = "Copy",
}: PropertyCopyButtonProps) {
  const disabled = !value;
  return (
    <CopyButton value={value ?? ""} timeout={COPIED_TIMEOUT}>
      {({ copied, copy }) => (
        <Tooltip
          label={copied ? "Copied" : label}
          withArrow
          disabled={disabled}
        >
          <ActionIcon
            variant="subtle"
            color={copied ? "teal" : "gray"}
            size="sm"
            aria-label={copied ? "Copied" : label}
            disabled={disabled}
            onClick={copy}
          >
            {copied ? (
              <IconCheck size={16} aria-hidden />
            ) : (
              <IconCopy size={16} aria-hidden />
            )}
          </ActionIcon>
        </Tooltip>
      )}
    </CopyButton>
  );
}
