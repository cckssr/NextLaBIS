import { fn } from "storybook/test";

/** True for a click of the person looking at the story, not of its test. */
const isRealClick = () => window.event?.isTrusted === true;

let real: Clipboard | undefined;

/**
 * Stands in for the clipboard in stories, since headless test browsers deny
 * it, and the test of a story must not replace what the person looking at it
 * has copied. A real click still copies. Use `stubClipboard` as a story's
 * `beforeEach` and assert on `clipboardWriteText`.
 */
export const clipboardWriteText = fn<(text: string) => Promise<void>>(
  async (text) => {
    if (isRealClick()) await real?.writeText(text);
  },
);

/** The same for values that are copied with their formatting. */
export const clipboardWrite = fn<(items: ClipboardItem[]) => Promise<void>>(
  async (items) => {
    if (isRealClick()) await real?.write(items);
  },
);

export function stubClipboard() {
  clipboardWriteText.mockClear();
  clipboardWrite.mockClear();
  real = navigator.clipboard;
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
