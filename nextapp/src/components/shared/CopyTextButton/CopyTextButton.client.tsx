"use client";

import { ActionIcon, Tooltip, VisuallyHidden } from "@mantine/core";
import { useTimeout } from "@mantine/hooks";
import { IconCheck, IconCopy, IconX } from "@tabler/icons-react";
import { useState } from "react";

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

/**
 * Puts the text on the clipboard, with `html` in both forms; the program that
 * pastes picks one. Only one call to the clipboard per click: a browser may
 * refuse a second one.
 */
async function writeToClipboard(text: string, html?: string) {
  // Browsers offer the clipboard only over https and on localhost.
  if (!("clipboard" in navigator)) throw new Error("No clipboard");
  if (!html || typeof ClipboardItem === "undefined") {
    return navigator.clipboard.writeText(text);
  }
  const asBlob = (content: string, type: string) =>
    new Blob([content], { type });
  return navigator.clipboard.write([
    new ClipboardItem({
      "text/plain": asBlob(text, "text/plain"),
      "text/html": asBlob(html, "text/html"),
    }),
  ]);
}

/** How the button looks before a click, and for a moment after it. */
const STATES = {
  idle: { color: "gray", Icon: IconCopy },
  copied: { color: "success", Icon: IconCheck, message: "Copied" },
  failed: {
    color: "danger",
    Icon: IconX,
    message: "The browser does not allow copying",
  },
} as const;

/** How long the button shows the result of a click, in ms. */
const RESULT_TIMEOUT = 1500;

/**
 * Copies a text to the clipboard: a property value, a code, or a whole
 * document such as JSON, where selecting all of it by hand is tedious. Shows
 * for a moment whether it worked.
 */
export function CopyTextButton({
  value,
  html,
  label = "Copy",
}: CopyTextButtonProps) {
  const [state, setState] = useState<keyof typeof STATES>("idle");
  const { start: resetLater } = useTimeout(
    () => setState("idle"),
    RESULT_TIMEOUT,
  );
  const { color, Icon, ...result } = STATES[state];
  const message = "message" in result ? result.message : "";

  async function copy(text: string) {
    try {
      await writeToClipboard(text, html);
      setState("copied");
    } catch {
      setState("failed");
    }
    resetLater();
  }

  return (
    <>
      <Tooltip label={message || label} withArrow disabled={!value}>
        <ActionIcon
          variant="subtle"
          color={color}
          size="sm"
          aria-label={label}
          disabled={!value}
          onClick={() => value && void copy(value)}
        >
          <Icon size={16} aria-hidden />
        </ActionIcon>
      </Tooltip>
      {/* The result, for screen readers. */}
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </>
  );
}
