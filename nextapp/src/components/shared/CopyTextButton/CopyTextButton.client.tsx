"use client";

import { ActionIcon, CopyButton, Tooltip } from "@mantine/core";
import { IconCheck, IconCopy } from "@tabler/icons-react";

export interface CopyTextButtonProps {
  /** The text to copy, in full. Empty or `null` disables the button. */
  value: string | null | undefined;
  /** Accessible name, e.g. `Copy JSON`. @default "Copy" */
  label?: string;
  /**
   * The same text with formatting. Programs such as Word take this one,
   * a plain text field takes `value`.
   */
  html?: string;
}

/** Puts both forms on the clipboard; the program that pastes picks one. */
async function copyFormatted(text: string, html: string) {
  if (!("clipboard" in navigator) || typeof ClipboardItem === "undefined") {
    return;
  }
  const asBlob = (content: string, type: string) =>
    new Blob([content], { type });
  await navigator.clipboard.write([
    new ClipboardItem({
      "text/plain": asBlob(text, "text/plain"),
      "text/html": asBlob(html, "text/html"),
    }),
  ]);
}

/** How long the button shows "Copied" after a click, in ms. */
const COPIED_TIMEOUT = 1500;

/**
 * Copies a text to the clipboard: a property value, a code, or a whole
 * document such as JSON, where selecting all of it by hand is tedious. Shows
 * a check mark and "Copied" for a moment after a click.
 */
export function CopyTextButton({
  value,
  html,
  label = "Copy",
}: CopyTextButtonProps) {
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
            color={copied ? "success" : "gray"}
            size="sm"
            aria-label={copied ? "Copied" : label}
            disabled={disabled}
            onClick={() => {
              copy();
              // Replaces the plain text; if the browser refuses, that stays.
              if (value && html) copyFormatted(value, html).catch(() => {});
            }}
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
