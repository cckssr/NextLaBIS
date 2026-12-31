/**
 * Lists as text a user can edit. Decisions are logged in the Storybook page
 * "Properties/Introduction", section Lists.
 *
 * - Numbers stand in a line, separated by semicolons. Spaces, line breaks and
 *   tabs separate them as well, so that cells of a spreadsheet can be pasted.
 * - Texts and timestamps have a line each.
 */
import type { PropertyParseResult } from "../model";
import { LIST_ERRORS } from "../codecs/listCodec";

/** A part of the text of a field. */
export interface TextRange {
  start: number;
  end: number;
}

/** Result of reading a list; `ranges` are the entries that do not parse. */
export type ListTextResult<TValue> =
  | { ok: true; value: TValue[] | null }
  | { ok: false; error: string; ranges: TextRange[] };

export const SEMICOLON_HINT =
  "Separate the entries with semicolons or spaces, e.g. 1.5; 2.5";

/** An entry in an error message is cut to this length. */
const MAX_QUOTE = 24;

/**
 * End of an entry; a line break after a semicolon belongs to it. A space always
 * separates, also in `12 345`, except around the sign of `1.5 × 10⁻³`. Narrow
 * and no-break spaces group digits: view mode shows `12\u202F345`.
 */
const NUMBER_SEPARATOR =
  /;[^\S\n\t]*\n?|\n|\t|(?<=[^\s;×xX*·]) +(?=[^\s;×xX*·])/g;
const LINE_SEPARATOR = /\n/g;

interface TextEntry extends TextRange {
  text: string;
}

/** Splits text at the separators, with the place of each trimmed entry. */
function split(text: string, separator: RegExp, offset = 0): TextEntry[] {
  const entries: TextEntry[] = [];
  let start = 0;
  const add = (end: number) => {
    const part = text.slice(start, end);
    const trimmed = part.trim();
    const from = start + (trimmed ? part.indexOf(trimmed) : 0);
    entries.push({
      text: trimmed,
      start: offset + from,
      end: offset + from + trimmed.length,
    });
  };
  for (const match of text.matchAll(separator)) {
    add(match.index);
    start = match.index + match[0].length;
  }
  add(text.length);
  return entries;
}

/**
 * An array as the ELN shows it, `[1.5, 2.5]`: here commas separate. Without
 * commas, as in `[1.5 2.5]`, it is read like a text without brackets.
 */
function splitBrackets(text: string): TextEntry[] | null {
  const match = /^(\s*\[)([^[\]]*)\]\s*$/.exec(text);
  if (!match) return null;
  const separator = match[2].includes(",") ? /,/g : NUMBER_SEPARATOR;
  return split(match[2], separator, match[1].length);
}

function read<TValue>(
  entries: readonly TextEntry[],
  parse: (text: string) => PropertyParseResult<TValue>,
): ListTextResult<TValue> {
  const values: TValue[] = [];
  const ranges: TextRange[] = [];
  let firstError: string | null = null;
  entries.forEach(({ text, start, end }, index) => {
    const result = parse(text);
    if (result.ok && result.value !== null) {
      values.push(result.value);
      return;
    }
    ranges.push({ start, end });
    const quote =
      text.length > MAX_QUOTE ? `${text.slice(0, MAX_QUOTE)}…` : text;
    firstError ??= result.ok
      ? LIST_ERRORS.entry(index, LIST_ERRORS.empty)
      : `Entry ${index + 1} (${quote}): ${result.error}`;
  });
  if (firstError !== null) return { ok: false, error: firstError, ranges };
  return { ok: true, value: values.length > 0 ? values : null };
}

/**
 * Reads numbers. Empty entries at the end are ignored; one between others is
 * an error, because it can be an empty cell, and leaving it out would shift
 * the numbers after it.
 */
export function parseNumberList<TValue>(
  input: string,
  parseNumber: (text: string) => PropertyParseResult<TValue>,
): ListTextResult<TValue> {
  const entries = splitBrackets(input) ?? split(input, NUMBER_SEPARATOR);
  while (entries.at(-1)?.text === "") entries.pop();
  return read(entries, (text) => {
    // In "[1, 2 3]", the space would be taken for a digit group. In "1, 2",
    // the first entry ends with a comma, which is no decimal separator.
    if (/[\d.,] +[\d.,+-]|,$/.test(text))
      return { ok: false, error: SEMICOLON_HINT };
    const result = parseNumber(text);
    return !result.ok && text.includes(",")
      ? { ok: false, error: SEMICOLON_HINT }
      : result;
  });
}

/** Reads an entry per line; lines without text are left out. */
export function parseLineList<TValue>(
  input: string,
  parseLine: (text: string) => PropertyParseResult<TValue>,
): ListTextResult<TValue> {
  return read(
    split(input, LINE_SEPARATOR).filter(({ text }) => text !== ""),
    parseLine,
  );
}
