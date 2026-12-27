/**
 * Rich text as openBIS stores it: HTML written by the ELN, or plain text from
 * imports and other tools. Small on purpose, because every form uses it; the
 * cleaning for display is in `safeHtml.ts`.
 */
import type { PropertyTypeDefinition } from "../properties/model";

/** Tags that tell HTML from text such as "T<300 K" or "<unknown>". */
const HTML_TAG =
  /<\/?(?:p|h[1-6]|div|span|br|hr|strong|b|em|i|u|s|strike|del|sub|sup|mark|code|pre|a|ul|ol|li|dl|dt|dd|blockquote|figure|img|iframe|script|table|tbody|thead|tr|td|th|html|body)(?:\s[^<>]*)?\/?>/i;

/** True for text with markup; everything else is shown as typed. */
export function isHtml(text: string): boolean {
  return HTML_TAG.test(text);
}

/** Text that shows up unchanged when it is used as HTML. */
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** The entities the editors write; others are rare enough to stay visible. */
const ENTITIES: Record<string, string> = {
  nbsp: " ",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  amp: "&",
};

function decodeEntities(text: string): string {
  return text.replace(
    /&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi,
    (all, dec, hex, name) => {
      if (name) return ENTITIES[name.toLowerCase()] ?? all;
      const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    },
  );
}

/**
 * The words of a rich text, one line per block, for places that show no
 * formatting: the comparison with a changed value, the layout of the form,
 * and the plain part of a copy. Only ever show the result as text, never as
 * HTML.
 */
export function toPlainText(stored: string): string {
  if (!isHtml(stored)) return stored;
  const text = stored
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .replace(/<img\b[^>]*?\balt="([^"]+)"[^>]*>/gi, "$1")
    .replace(/<\/t[dh]>\s*<t[dh]\b[^>]*>/gi, "\t")
    .replace(/<br\b[^>]*>/gi, "\n")
    .replace(
      /<\/?(?:p|h[1-6]|div|pre|ul|ol|li|blockquote|figure|figcaption|table|tr|hr)\b[^>]*>/gi,
      "\n",
    )
    .replace(/<[^>]*>/g, "");
  return decodeEntities(text)
    .split("\n")
    .map((line) => line.replace(/^ +| +$/g, ""))
    .filter((line) => line !== "")
    .join("\n");
}

/**
 * True when the ELN edits the property with its `Word Processor`, so its
 * value is rich text.
 */
export function isRichTextProperty({
  dataType,
  metaData,
}: PropertyTypeDefinition): boolean {
  return (
    dataType === "MULTILINE_VARCHAR" &&
    metaData?.custom_widget?.toUpperCase() === "WORD PROCESSOR"
  );
}
