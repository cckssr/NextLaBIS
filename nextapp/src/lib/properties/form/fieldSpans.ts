import { isRichTextProperty } from "../../richText/richTextValue";
import { getEntryType } from "../listProperty";
import {
  PROPERTY_FIELD_MIN_WIDTH,
  PROPERTY_LAYOUT,
  type PropertyLayout,
  type PropertyTypeDefinition,
} from "../model";

/** Most columns the property form shows. */
export const MAX_PROPERTY_COLUMNS = 4;

/** Space between two columns, in px. */
const COLUMN_GAP = 16;

/** Mean width of a character in px: `sm` text, and `xs` monospace. */
const CHARACTER_WIDTH = { line: 7, text: 7, code: 7.25, document: 7 };

/** Padding of a code block and its copy button, in px. */
const CODE_PADDING = 52;

/** A block that would get higher than this takes more columns, in lines. */
const MAX_BLOCK_LINES = 8;

export interface FieldContent {
  layout: PropertyLayout;
  /** The stored value as its field shows it; `null` when unset. */
  text: string | null;
}

/** How the value of a property takes space in the form. */
export function getPropertyLayout(
  propertyType: PropertyTypeDefinition,
): PropertyLayout {
  // A list can get long whatever its entries are.
  if (getEntryType(propertyType)) return "text";
  return isRichTextProperty(propertyType)
    ? "document"
    : PROPERTY_LAYOUT[propertyType.dataType];
}

/** Lines of a value over so many columns, at their smallest width. */
function countLines({ layout, text }: FieldContent, span: number): number {
  if (text === null) return 1;
  const width =
    span * PROPERTY_FIELD_MIN_WIDTH +
    (span - 1) * COLUMN_GAP -
    (layout === "code" ? CODE_PADDING : 0);
  const perLine = Math.floor(width / CHARACTER_WIDTH[layout]);
  return text
    .split("\n")
    .reduce(
      (lines, line) => lines + Math.max(1, Math.ceil(line.length / perLine)),
      0,
    );
}

/** Lines that only exist because the value is wider than its field. */
function countWraps(content: FieldContent, span: number): number {
  return countLines(content, span) - (content.text ?? "").split("\n").length;
}

function smallestSpan(content: FieldContent, columns: number): number {
  if (content.layout === "line") return 1;
  if (content.layout === "document") return columns;
  for (let span = 1; span < columns; span++) {
    if (countLines(content, span) <= MAX_BLOCK_LINES) return span;
  }
  return columns;
}

/** Gives the free columns of a row to the fields that can use them. */
function fillRow(
  row: readonly FieldContent[],
  spans: readonly number[],
  columns: number,
): number[] {
  const filled = [...spans];
  let free = columns - filled.reduce((sum, span) => sum + span, 0);
  for (; free > 0; free--) {
    const wraps = row.map((content, i) => countWraps(content, filled[i]));
    const most = Math.max(...wraps);
    const index =
      most > 0
        ? wraps.indexOf(most)
        : row.findLastIndex((content) => content.layout !== "line");
    if (index === -1) break;
    filled[index]++;
  }
  return filled;
}

/**
 * How many of the `columns` each field takes, so that rows have few gaps. The
 * order of the fields stays.
 *
 * - A text block or code takes as few columns as it needs to stay low, so that
 *   it fits next to other fields.
 * - A document, i.e. rich text, takes the whole row: it can hold tables, and
 *   its toolbar needs the room.
 * - Columns left at the end of a row go to the value that wraps most, else to
 *   a block. A row with only short values keeps its gap.
 */
export function getFieldSpans(
  contents: readonly FieldContent[],
  columns: number,
): number[] {
  const result: number[] = [];
  let row: FieldContent[] = [];
  let spans: number[] = [];
  let used = 0;
  for (const content of contents) {
    const span = smallestSpan(content, columns);
    if (used + span > columns) {
      result.push(...fillRow(row, spans, columns));
      row = [];
      spans = [];
      used = 0;
    }
    row.push(content);
    spans.push(span);
    used += span;
  }
  if (row.length > 0) result.push(...fillRow(row, spans, columns));
  return result;
}
