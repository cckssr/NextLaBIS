import { Editor } from "@tiptap/core";

import { RICH_TEXT_EXTENSIONS } from "./extensions";
import { toEditorHtml, toStoredHtml } from "./storedHtml";

/**
 * What the editor would write for a stored text without any change to it. Two
 * uses: a result equal to this one is no change, and what is missing in it
 * would get lost (`findLostFormatting`).
 */
export function throughEditor(stored: string): string | null {
  const editor = new Editor({
    element: null,
    extensions: RICH_TEXT_EXTENSIONS,
    content: toEditorHtml(stored),
  });
  const html = toStoredHtml(editor.getHTML());
  editor.destroy();
  return html;
}
