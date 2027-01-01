import { getMarkRange, type Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

/** The link at the cursor, or the selected text that is to become one. */
export interface LinkTarget {
  from: number;
  to: number;
  /** Its text; `null` if it cannot be edited as one line, e.g. with an image. */
  text: string | null;
  /** The address, `""` without a link. */
  href: string;
}

export function getLinkTarget({ state, schema }: Editor): LinkTarget {
  const { selection, doc } = state;
  const { $from } = selection;
  const link = schema.marks.link;
  // With a selection, its start can be the end of a link before it.
  const range =
    getMarkRange($from, link) ?? getMarkRange(selection.$to, link) ?? null;
  const covers =
    range !== null && range.from <= selection.from && range.to >= selection.to;
  const { from, to } = covers ? range : selection;

  let href = "";
  let isPlainText = $from.sameParent(doc.resolve(to));
  doc.nodesBetween(from, to, (node) => {
    if (!node.isInline) return;
    if (!node.isText) isPlainText = false;
    const mark = link.isInSet(node.marks);
    if (mark && href === "") href = String(mark.attrs.href ?? "");
  });
  return {
    from,
    to,
    text: isPlainText ? doc.textBetween(from, to) : null,
    href,
  };
}

/**
 * Links the target to `href`. A new `text` replaces the old one and takes on
 * the formatting at its start; an unchanged one keeps all of its formatting.
 */
export function applyLink(
  editor: Editor,
  { from, to, text: oldText }: LinkTarget,
  { text, href }: { text: string; href: string },
) {
  editor.commands.command(({ tr, state }) => {
    const type = state.schema.marks.link;
    const link = type.create({ href });
    // The address is what the user wants, not what typing it would link.
    tr.setMeta("preventAutolink", true);
    if (oldText === null || (text === oldText && text !== "")) {
      tr.addMark(from, to, link);
      return true;
    }
    const marks =
      from === to
        ? (state.storedMarks ?? tr.doc.resolve(from).marks())
        : (tr.doc.nodeAt(from)?.marks ?? []);
    const node = state.schema.text(text || href, link.addToSet(marks));
    tr.replaceWith(from, to, node);
    // Text typed next is not part of the link.
    tr.setSelection(TextSelection.create(tr.doc, from + node.nodeSize));
    tr.removeStoredMark(type);
    return true;
  });
}

export function removeLink(editor: Editor, { from, to }: LinkTarget) {
  editor.commands.command(({ tr, state }) => {
    tr.removeMark(from, to, state.schema.marks.link);
    return true;
  });
}
