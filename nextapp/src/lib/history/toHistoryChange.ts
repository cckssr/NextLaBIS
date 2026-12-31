import { parseCommentLog } from "@/lib/comments/commentLog";
import type { StoredComment } from "@/lib/comments/model";
import {
  isCommentLog,
  isSpreadsheet,
} from "@/lib/properties/form/propertyAccess";
import type {
  PropertyAssignment,
  RawPropertyValue,
} from "@/lib/properties/model";
import { isRichTextProperty, toPlainText } from "@/lib/richText/richTextValue";
import type { HistoryChange, LinkedEntity, StoredChange } from "./model";
import { diffText } from "./textDiff";

/** A single line is compared word by word from this length on. */
const LONG_TEXT = 80;
/** A list is compared entry by entry from this length on. */
const LONG_LIST = 10;
/** Links shown of one change; the others are only counted. */
const MAX_LINKS = 20;

const isSameComment = (a: StoredComment, b: StoredComment) =>
  a.date?.getTime() === b.date?.getTime() &&
  a.userId === b.userId &&
  a.text === b.text;

function toCommentChange(
  before: RawPropertyValue,
  after: RawPropertyValue,
): HistoryChange {
  const old = parseCommentLog(before) ?? [];
  const now = parseCommentLog(after) ?? [];
  return {
    type: "comments",
    added: now.filter((c) => !old.some((o) => isSameComment(o, c))),
    removedCount: old.filter((o) => !now.some((c) => isSameComment(o, c)))
      .length,
  };
}

/** Stored entries in a line; an array among them stays recognizable. */
const joinEntries = (entries: readonly unknown[]): string =>
  entries
    .map((entry) => (Array.isArray(entry) ? entry.join("; ") : String(entry)))
    .join(entries.some(Array.isArray) ? " | " : "; ");

/** A value as one text, if that is how to compare it; `null` otherwise. */
function toLongText(
  { propertyType }: PropertyAssignment,
  value: RawPropertyValue,
): string | null {
  if (Array.isArray(value))
    return value.length > LONG_LIST ? joinEntries(value) : null;
  if (typeof value !== "string") return null;
  switch (propertyType.dataType) {
    case "MULTILINE_VARCHAR":
      return isRichTextProperty(propertyType) ? toPlainText(value) : value;
    case "XML":
    case "JSON":
      return value;
    case "VARCHAR":
      return value.length > LONG_TEXT ? value : null;
    default:
      return null;
  }
}

const toText = (value: RawPropertyValue) =>
  Array.isArray(value) ? joinEntries(value) : String(value);

function toPropertyChange(
  change: Extract<StoredChange, { type: "property" }>,
  assignment: PropertyAssignment | undefined,
): HistoryChange {
  const { code, before, after } = change;
  // The type no longer has the property.
  if (!assignment) return change;
  if (isCommentLog(assignment)) return toCommentChange(before, after);
  if (isSpreadsheet(assignment))
    return { type: "opaque", code, reason: "spreadsheet" };

  const old = toLongText(assignment, before);
  const now = toLongText(assignment, after);
  if (old === null && now === null) return change;
  // One of them can be short enough to be shown as it is.
  const [from, to] = [
    before === null ? null : (old ?? toText(before)),
    after === null ? null : (now ?? toText(after)),
  ];
  return from === to
    ? { type: "opaque", code, reason: "formatting" }
    : { type: "text", code, diff: diffText(from, to) };
}

export const toShownLinks = (entities: readonly LinkedEntity[]) => ({
  entities: entities.slice(0, MAX_LINKS),
  count: entities.length,
});

/** Turns a stored difference into what a user can compare. */
export function toHistoryChange(
  change: StoredChange,
  assignments: ReadonlyMap<string, PropertyAssignment>,
): HistoryChange {
  if (change.type === "property")
    return toPropertyChange(change, assignments.get(change.code));
  if (change.type === "move") return change;
  return {
    ...change,
    added: toShownLinks(change.added),
    removed: toShownLinks(change.removed),
  };
}
