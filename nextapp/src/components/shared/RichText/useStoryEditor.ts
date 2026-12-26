import { useEditor, type Editor } from "@tiptap/react";

import { RICH_TEXT_EXTENSIONS } from "@/lib/richText/extensions";
import { toEditorHtml, toStoredHtml } from "@/lib/richText/storedHtml";

/** The editor of the current story, to read its text. */
let current: Editor | null = null;

/** An editor for stories of a single part of the toolbar. */
export function useStoryEditor(text: string, label: string): Editor | null {
  return useEditor({
    extensions: RICH_TEXT_EXTENSIONS,
    content: toEditorHtml(text),
    immediatelyRender: false,
    editorProps: { attributes: { role: "textbox", "aria-label": label } },
    onCreate: ({ editor }) => {
      current = editor;
    },
  });
}

/** What would be stored now in the story's editor. */
export const storedText = () => toStoredHtml(current?.getHTML() ?? "");

const editorUpdates = () => new Promise((resolve) => setTimeout(resolve, 50));

/**
 * Clicks into the text and waits until the cursor is there. The first focus
 * puts the cursor back to where it was, so a single simulated click is lost.
 */
export async function clickIntoText(
  userEvent: { click: (element: Element) => Promise<void> },
  element: HTMLElement,
) {
  element.closest<HTMLElement>("[contenteditable]")?.focus();
  await editorUpdates();
  await userEvent.click(element);
  await editorUpdates();
}

/** Puts the cursor into the middle of a text, which a click cannot do. */
export function placeCursorIn(text: string) {
  current?.state.doc.descendants((node, position) => {
    const index = node.text?.indexOf(text) ?? -1;
    if (index < 0) return;
    current?.commands.focus(position + index + Math.floor(text.length / 2));
  });
}
