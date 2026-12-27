/**
 * What the rich text editor can hold: the markup of the ELN editor
 * (CKEditor 5) and nothing the ELN would drop when someone saves there.
 *
 * Loaded only together with the editor, not for reading.
 */
import {
  mergeAttributes,
  Node,
  textblockTypeInputRule,
  type Extensions,
} from "@tiptap/core";
import { Heading } from "@tiptap/extension-heading";
import { Highlight } from "@tiptap/extension-highlight";
import { HorizontalRule } from "@tiptap/extension-horizontal-rule";
import { Italic } from "@tiptap/extension-italic";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import {
  BackgroundColor,
  Color,
  FontFamily,
  FontSize,
  TextStyle,
} from "@tiptap/extension-text-style";
import { StarterKit } from "@tiptap/starter-kit";

import { toCleanHtml } from "./safeHtml";

/** Attribute that is kept as written; `null` leaves it out. */
const rawAttribute = (name: string) => ({
  default: null,
  parseHTML: (element: HTMLElement) => element.getAttribute(name),
});

/** Heading levels the ELN offers as "Heading 1" to "Heading 3". */
const HeadingLikeEln = Heading.extend({
  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^(#{1,4})\s$/,
        type: this.type,
        getAttributes: ([, marks]) => ({ level: Math.max(2, marks.length) }),
      }),
    ];
  },
});

/** Written as `<i>`, like the ELN does. */
const ItalicLikeEln = Italic.extend({
  renderHTML: ({ HTMLAttributes }) => ["i", HTMLAttributes, 0],
});

/** The ELN keeps a marker only with a colour, which is a class. */
export const DEFAULT_MARKER = { class: "marker-yellow" };

const HighlightLikeEln = Highlight.extend({
  addAttributes: () => ({ class: rawAttribute("class") }),
  addKeyboardShortcuts() {
    return {
      "Mod-Shift-h": () =>
        this.editor.commands.toggleMark(this.name, DEFAULT_MARKER),
    };
  },
});

/** The ELN writes sizes as classes, e.g. `text-big`. */
const TextStyleLikeEln = TextStyle.extend({
  addAttributes() {
    return { ...this.parent?.(), class: rawAttribute("class") };
  },
  parseHTML() {
    return [
      ...(this.parent?.() ?? []),
      { tag: 'span[class^="text-"]', consuming: false },
    ];
  },
});

/** Kept where it exists, but not offered: the ELN editor drops it. */
const KeptHorizontalRule = HorizontalRule.extend({ addInputRules: () => [] });

/** The figure around a table carries its width and alignment. */
const tableFigure = (table: HTMLElement) =>
  table.parentElement?.closest("figure.table") ?? null;

const TableLikeEln = Table.extend({
  addAttributes: () => ({
    style: { ...rawAttribute("style"), rendered: false },
    figureClass: {
      default: "table",
      rendered: false,
      parseHTML: (element) =>
        tableFigure(element)?.getAttribute("class") ?? "table",
    },
    figureStyle: {
      default: null,
      rendered: false,
      parseHTML: (element) =>
        tableFigure(element)?.getAttribute("style") ?? null,
    },
  }),
  renderHTML: ({ node: { attrs } }) => [
    "figure",
    { class: attrs.figureClass, style: attrs.figureStyle },
    ["table", { style: attrs.style }, ["tbody", 0]],
  ],
});

/** Attribute of a merged cell; 1 is the default and left out. */
const spanAttribute = (name: "colspan" | "rowspan") => ({
  default: 1,
  parseHTML: (element: HTMLElement) =>
    Math.max(1, parseInt(element.getAttribute(name) ?? "", 10) || 1),
  renderHTML: (attributes: Record<string, unknown>) =>
    attributes[name] === 1 ? {} : { [name]: attributes[name] },
});

const cellAttributes = () => ({
  colspan: spanAttribute("colspan"),
  rowspan: spanAttribute("rowspan"),
  // Required by the table commands; widths are in the styles.
  colwidth: { default: null, rendered: false, parseHTML: () => null },
  style: rawAttribute("style"),
});

/** The element behind the HTML of a kept block. */
function kept(html: string): HTMLElement {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  return (body.firstElementChild as HTMLElement | null) ?? body;
}

/** HTML that the editor shows and moves, but never looks into. */
const htmlAttribute = {
  default: "",
  rendered: false,
  // Pasted content arrives here as well, so clean it at this point.
  parseHTML: (element: HTMLElement) => toCleanHtml(element.outerHTML),
};

/** An image with caption, or an embedded video: one block, kept as it is. */
const KeptFigure = Node.create({
  name: "keptFigure",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ html: htmlAttribute }),
  parseHTML: () => [
    { tag: "figure.image", priority: 100 },
    { tag: "figure.media", priority: 100 },
  ],
  renderHTML: ({ node }) => kept(node.attrs.html),
});

/** An image within a line, as the older ELN editor (CKEditor 4) wrote it. */
const KeptImage = Node.create({
  name: "keptImage",
  group: "inline",
  inline: true,
  atom: true,
  draggable: true,
  addAttributes: () => ({ html: htmlAttribute }),
  parseHTML: () => [{ tag: "img" }],
  renderHTML: ({ node, HTMLAttributes }) =>
    node.attrs.html
      ? kept(node.attrs.html)
      : ["img", mergeAttributes(HTMLAttributes)],
});

/** Only complete addresses: "analysis.py" is a file, not a site in Paraguay. */
const isWebAddress = (text: string) => /^(?:https?:\/\/|www\.)/i.test(text);

export const RICH_TEXT_EXTENSIONS: Extensions = [
  StarterKit.configure({
    code: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    italic: false,
    link: {
      openOnClick: false,
      defaultProtocol: "https",
      shouldAutoLink: isWebAddress,
      HTMLAttributes: { target: null, rel: null, class: null },
    },
  }),
  HeadingLikeEln,
  ItalicLikeEln,
  KeptHorizontalRule,
  HighlightLikeEln,
  Subscript,
  Superscript,
  TextStyleLikeEln,
  Color,
  BackgroundColor,
  FontFamily,
  FontSize,
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TableLikeEln,
  TableRow,
  TableHeader.extend({ addAttributes: cellAttributes }),
  TableCell.extend({ addAttributes: cellAttributes }),
  KeptFigure,
  KeptImage,
];

/**
 * Typing these at the start of a line formats it: "- ", "1. ", "## ". Others,
 * such as "> 5 nm" or "a*b*c", are common in lab notes and stay text.
 */
export const RICH_TEXT_INPUT_RULES = ["heading", "bulletList", "orderedList"];
