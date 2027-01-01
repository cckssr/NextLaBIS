/**
 * Rich text for display: stored HTML without anything that could run code or
 * break out of its place on the page. Works the same on the server and in the
 * browser, so the text is part of the first paint.
 */
import sanitizeHtml from "sanitize-html";

import { toObjectPage } from "./objectLink";
import { escapeHtml, isHtml } from "./richTextValue";

/** Elements the ELN writes, and a few that imports and scripts use. */
const ALLOWED_TAGS = [
  ...["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "hr", "br"],
  ...["div", "pre", "dl", "dt", "dd"],
  ...["strong", "b", "em", "i", "u", "ins", "s", "strike", "del"],
  ...["sub", "sup", "span", "mark", "code", "small", "a"],
  ...["ul", "ol", "li"],
  ...["figure", "figcaption", "img", "oembed"],
  ...["table", "caption", "colgroup", "col", "thead", "tbody", "tfoot"],
  ...["tr", "th", "td"],
];

/** Classes of the ELN editor (CKEditor 5); all others mean nothing here. */
const ALLOWED_CLASSES = [
  "image",
  "image_resized",
  "image-style-*",
  "table",
  "media",
  "marker-*",
  "pen-*",
  "text-tiny",
  "text-small",
  "text-big",
  "text-huge",
];

/** Any plain value or colour function, but no `url()` and nothing nested. */
const STYLE_VALUE = [
  /^(?:[\w\s.,%#'"/+-]|(?:rgb|rgba|hsl|hsla)\([\w\s.,%/+-]*\))+$/i,
];

/** Styles that format text. None can move content over other parts of the page. */
const ALLOWED_STYLES = Object.fromEntries(
  [
    ...["color", "background-color"],
    ...["font-family", "font-size", "font-style", "font-weight"],
    ...["text-align", "text-decoration", "text-decoration-line"],
    ...["vertical-align", "list-style-type"],
    ...["width", "height", "padding", "margin-left", "float"],
    ...["border", "border-top", "border-right", "border-bottom"],
    ...["border-left", "border-color", "border-style", "border-width"],
    "border-collapse",
  ].map((property) => [property, STYLE_VALUE]),
);

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    "*": ["class", "style"],
    a: ["href", "target", "rel", "title"],
    img: ["src", "srcset", "sizes", "alt", "title", "width", "height"],
    oembed: ["url"],
    ol: ["start", "type", "reversed"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
    table: ["border"],
    col: ["span"],
  },
  allowedClasses: { "*": ALLOWED_CLASSES },
  allowedStyles: { "*": ALLOWED_STYLES },
  allowedSchemes: ["http", "https", "ftp", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowedSchemesAppliedToAttributes: ["href", "src", "url"],
};

export interface ViewHtmlOptions {
  /** Links to objects in the ELN open their page here instead. */
  objectPages?: {
    /** Of the own openBIS server; without it, only addresses without a server count. */
    openbisOrigin?: string;
  };
}

const viewOptions = ({
  objectPages,
}: ViewHtmlOptions): sanitizeHtml.IOptions => ({
  ...OPTIONS,
  transformTags: {
    a: (tagName, attribs): sanitizeHtml.Tag => {
      const page =
        objectPages &&
        toObjectPage(attribs.href ?? "", objectPages.openbisOrigin);
      if (page) return { tagName, attribs: { href: page } };
      return {
        tagName,
        // Reading is not left by accident, and the other page gets no access.
        attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" },
      };
    },
    // The ELN stores embedded videos and maps only by their address.
    oembed: (_tagName, { url = "" }) => ({
      tagName: "a",
      attribs: { href: url, target: "_blank", rel: "noopener noreferrer" },
      text: url,
    }),
  },
});

/** A plain text as HTML: blank lines separate paragraphs. */
function textToHtml(text: string): string {
  return escapeHtml(text.replace(/\r\n?/g, "\n"))
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replaceAll("\n", "<br>")}</p>`)
    .join("");
}

/**
 * The stored text as clean HTML that keeps the markup of the ELN, for the
 * editor. Text without markup becomes paragraphs.
 */
export function toCleanHtml(stored: string): string {
  return isHtml(stored) ? sanitizeHtml(stored, OPTIONS) : textToHtml(stored);
}

/** True if clean HTML contains an image itself, not only its address. */
export function hasEmbeddedImage(cleanHtml: string): boolean {
  return /<img\b[^>]*\ssrc="data:/i.test(cleanHtml);
}

/**
 * The stored text as clean HTML for reading. Links open in a new tab, and
 * embedded media become links.
 */
export function toViewHtml(
  stored: string,
  options: ViewHtmlOptions = {},
): string {
  return isHtml(stored)
    ? sanitizeHtml(stored, viewOptions(options))
    : textToHtml(stored);
}
