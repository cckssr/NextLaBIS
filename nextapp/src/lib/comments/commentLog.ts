/**
 * The format in which the openBIS ELN keeps comments: one XML property for all
 * comments of an entity,
 *
 *     <root><commentEntry date="1764579600000" person="jdoe">Text</commentEntry></root>
 *
 * The ELN reads only the first text node of an entry, and starts a new log if
 * the value does not contain `<root>` literally. What is written here has to
 * survive both.
 */
import { scanXml } from "@/lib/properties/codecs/xmlSyntax";
import type { RawPropertyValue } from "@/lib/properties/model";
import { isEmptyRawValue } from "@/lib/properties/rawPropertyValue";
import type { StoredComment } from "./model";

/** Said instead of the comments, and if one cannot be added. */
export const COMMENT_LOG_UNREADABLE =
  "The stored comments are not in the format of the openBIS ELN. NextLaBIS leaves them unchanged.";

const ROOT = "root";
const ENTRY = "commentEntry";

/** Later than any real comment; such dates cannot be formatted. */
const MAX_TIME = Date.UTC(9999, 11, 31);

/** Characters XML does not allow, not even escaped. */
const NOT_IN_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeEntity(reference: string): string {
  const name = reference.slice(1, -1);
  if (!name.startsWith("#")) return ENTITIES[name] ?? reference;
  const code = name.startsWith("#x")
    ? parseInt(name.slice(2), 16)
    : parseInt(name.slice(1), 10);
  return code <= 0x10ffff ? String.fromCodePoint(code) : reference;
}

const decodeEntities = (text: string) => text.replace(/&[^;]+;/g, decodeEntity);

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function toDate(value: string | undefined): Date | null {
  const time = value?.trim() ? Number(value) : NaN;
  return time >= 0 && time <= MAX_TIME ? new Date(time) : null;
}

/**
 * Reads the comments of an entity, in the order they are stored: oldest first.
 *
 * @returns `null` if the value is no comment log
 */
export function parseCommentLog(
  raw: RawPropertyValue | undefined,
): StoredComment[] | null {
  if (isEmptyRawValue(raw)) return [];
  if (typeof raw !== "string") return null;
  const { tokens, error } = scanXml(raw);
  if (error) return null;

  const comments: StoredComment[] = [];
  /** Open elements, from the root to the current one. */
  const path: string[] = [];
  let attributes: Record<string, string> = {};
  let attributeName = "";
  /** Between `<` and `>`, where white space is no content. */
  let inTag = false;
  let closing = false;
  let hasRoot = false;
  const current = () =>
    path.at(-1) === ENTRY ? comments[comments.length - 1] : undefined;

  for (const { type, text } of tokens) {
    if (type === "tagName") {
      if (closing) continue;
      if (path.length === 0) {
        if (text !== ROOT) return null;
        hasRoot = true;
      }
      path.push(text);
      attributes = {};
    } else if (type === "attributeName") {
      attributeName = text;
    } else if (type === "attributeValue") {
      attributes[attributeName] = decodeEntities(text.slice(1, -1));
    } else if (type === "punctuation") {
      // One token can end a tag and start the next one: `></`.
      for (const mark of text.match(/<\/|\/>|<|>/g) ?? []) {
        if (mark === "<" || mark === "</") {
          inTag = true;
          closing = mark === "</";
          continue;
        }
        inTag = false;
        if (!closing && path.at(-1) === ENTRY) {
          comments.push({
            date: toDate(attributes.date),
            userId: attributes.person || null,
            text: "",
          });
        }
        if (closing || mark === "/>") path.pop();
        closing = false;
      }
    } else if (!inTag) {
      const comment = current();
      if (!comment) continue;
      if (type === "text") comment.text += text;
      if (type === "entity") comment.text += decodeEntities(text);
      if (type === "cdata") comment.text += text.slice(9, -3);
    }
  }
  return hasRoot ? comments : null;
}

/** The text of a new comment as it is stored, or "" if nothing is left. */
export const normalizeCommentText = (text: string) =>
  text.replace(/\r\n?/g, "\n").replace(NOT_IN_XML, "").trim();

/**
 * Adds a comment to a log. What is there stays the same, character by
 * character, also what NextLaBIS does not know.
 *
 * @returns The new value, or `null` if the old one is no comment log: writing
 *   it would lose what is there
 */
export function appendComment(
  raw: RawPropertyValue | undefined,
  { date, userId, text }: { date: Date; userId: string; text: string },
): string | null {
  const before = parseCommentLog(raw);
  if (!before) return null;
  const entry =
    `<${ENTRY} date="${date.getTime()}" person="${escapeXml(userId)}">` +
    `${escapeXml(normalizeCommentText(text))}</${ENTRY}>`;
  if (typeof raw !== "string" || isEmptyRawValue(raw))
    return `<${ROOT}>${entry}</${ROOT}>`;

  // The ELN leaves an empty root when a log has no entries.
  const emptyRoot = /<root\s*\/>(?=\s*$)/;
  const end = raw.lastIndexOf(`</${ROOT}`);
  const next = emptyRoot.test(raw)
    ? raw.replace(emptyRoot, () => `<${ROOT}>${entry}</${ROOT}>`)
    : raw.slice(0, end) + entry + raw.slice(end);

  // `</root` can also be in an XML comment behind the root.
  const isAdded = parseCommentLog(next)?.length === before.length + 1;
  return isAdded ? next : null;
}
