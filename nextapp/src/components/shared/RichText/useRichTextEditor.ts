import type { EditorView } from "@tiptap/pm/view";
import { useEditor, type Editor } from "@tiptap/react";
import { useRef, useState } from "react";

import {
  RICH_TEXT_EXTENSIONS,
  RICH_TEXT_INPUT_RULES,
} from "@/lib/richText/extensions";
import { findLostFormatting } from "@/lib/richText/findLostFormatting";
import {
  preparePastedHtml,
  toEditorHtml,
  toStoredHtml,
} from "@/lib/richText/storedHtml";
import { throughEditor } from "@/lib/richText/throughEditor";

export interface UseRichTextEditorOptions {
  /** The text as stored; read once. */
  value: string;
  /** Puts the cursor into the text at the start. */
  autoFocus: boolean;
  onChange: (value: string | null) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** ARIA attributes and id of the text. */
  attributes: Record<string, string>;
  /** Alt+F10, the usual key for the toolbar of an editor. */
  onToolbarKey: () => void;
  /** Ctrl+K, the usual key for a link. */
  onLinkKey: () => void;
  /** Images were pasted or dropped, which cannot be stored yet. */
  onImagesRejected: () => void;
}

/** Depth of the list at the cursor; 0 outside of a list. */
function listDepth({ state }: Editor): number {
  const { $from } = state.selection;
  let depth = 0;
  for (let level = $from.depth; level > 0; level--) {
    if ($from.node(level).type.name === "listItem") depth++;
  }
  return depth;
}

/** Events that change a text. */
const EDITING_EVENTS = [
  "beforeinput",
  "compositionstart",
  "cut",
  "drop",
  "paste",
] as const;

/** The browser disables inputs in a `fieldset`, but not an editable text. */
const isDisabled = (text: HTMLElement) => text.matches("fieldset:disabled *");

/** Stops an event that would change a disabled text. */
function stopIfDisabled({ dom }: EditorView, event: Event): boolean {
  if (!isDisabled(dom)) return false;
  event.preventDefault();
  return true;
}

/**
 * State of the editor for one stored text.
 *
 * Only a change is reported: opening and leaving the text reports nothing, and
 * undoing every change reports the stored text again, exactly as it was. So
 * the notation of the ELN stays wherever nobody edits.
 */
export function useRichTextEditor({
  value,
  autoFocus,
  onChange,
  onFocus,
  onBlur,
  attributes,
  onToolbarKey,
  onLinkKey,
  onImagesRejected,
}: UseRichTextEditorOptions) {
  // Known before the first render, so the text never opens for a moment.
  // `value` follows the changes, so the stored text is kept here.
  const [{ stored, unchangedHtml, lost }] = useState(() => {
    const html = throughEditor(value);
    return {
      stored: value,
      unchangedHtml: html,
      lost: findLostFormatting(value, html),
    };
  });
  const reported = useRef<string | null>(value);
  // After Escape, the next Tab leaves the text, also in a list or a table.
  const isLeaving = useRef(false);

  function handleKeyDown(event: KeyboardEvent): boolean {
    const wasLeaving = isLeaving.current;
    // Shift alone comes before Shift+Tab.
    if (event.key !== "Shift") isLeaving.current = event.key === "Escape";
    if (event.key === "F10" && event.altKey) {
      event.preventDefault();
      onToolbarKey();
      return true;
    }
    if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onLinkKey();
      return true;
    }
    if (event.key !== "Tab" || !editor) return false;
    // `true` without `preventDefault`: the browser moves the focus. On the
    // top level, Shift+Tab would silently turn the item into a paragraph.
    const wouldDissolveList =
      event.shiftKey && listDepth(editor) === 1 && !editor.isActive("table");
    return wasLeaving || wouldDissolveList;
  }

  const editor = useEditor({
    extensions: RICH_TEXT_EXTENSIONS,
    enableInputRules: RICH_TEXT_INPUT_RULES,
    enablePasteRules: ["link"],
    content: toEditorHtml(value),
    // A text with formatting it would lose is not on the page yet.
    autofocus: autoFocus && lost.length === 0,
    // Only the browser renders this component (`RichTextInput`).
    immediatelyRender: true,
    // The toolbar renders by itself, the text without React.
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: { role: "textbox", "aria-multiline": "true", ...attributes },
      handleDOMEvents: {
        ...Object.fromEntries(
          EDITING_EVENTS.map((name) => [name, stopIfDisabled]),
        ),
        // Tab and the shortcuts of the page still work in a disabled text.
        keydown: (view, event) => isDisabled(view.dom) || handleKeyDown(event),
      },
      transformPastedHTML(html) {
        const pasted = preparePastedHtml(html);
        if (pasted.droppedImages > 0) onImagesRejected();
        return pasted.html;
      },
      handlePaste(_view, event) {
        const data = event.clipboardData;
        // Office programs add a picture of the text they copy.
        if (!data?.files.length || data.types.includes("text/html")) {
          return false;
        }
        onImagesRejected();
        return true;
      },
      handleDrop(_view, event) {
        if (!event.dataTransfer?.files.length) return false;
        // Otherwise the browser would open the file instead of the page.
        event.preventDefault();
        onImagesRejected();
        return true;
      },
    },
    onUpdate({ editor }) {
      const html = toStoredHtml(editor.getHTML());
      const next = html === unchangedHtml ? stored : html;
      if (next === reported.current) return;
      reported.current = next;
      onChange(next === "" ? null : next);
    },
    onFocus: () => {
      isLeaving.current = false;
      onFocus?.();
    },
    onBlur: () => onBlur?.(),
  });

  return { editor, lost };
}
