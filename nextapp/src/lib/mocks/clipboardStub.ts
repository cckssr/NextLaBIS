import { fn } from "storybook/test";

/**
 * Stands in for the clipboard in stories, since headless test browsers deny
 * it. Use `stubClipboard` as a story's `beforeEach` and assert on
 * `clipboardWriteText`.
 */
export const clipboardWriteText = fn<(text: string) => Promise<void>>(
  async () => {},
);

/** The same for values that are copied with their formatting. */
export const clipboardWrite = fn<(items: ClipboardItem[]) => Promise<void>>(
  async () => {},
);

export function stubClipboard() {
  clipboardWriteText.mockClear();
  clipboardWrite.mockClear();
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: clipboardWriteText, write: clipboardWrite },
  });
  return () => {
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else delete (navigator as { clipboard?: Clipboard }).clipboard;
  };
}
