import { diffWordsWithSpace } from "diff";

/** A piece of a text: in both versions, only in the new, or only in the old. */
export interface TextPart {
  kind: "same" | "added" | "removed";
  text: string;
}

export interface TextDiff {
  /** The changed places, with a few words around them. */
  excerpt: TextPart[];
  /** Everything, if it is more than the excerpt and not too long to show. */
  full: TextPart[] | null;
}

/** Characters shown before and after a changed place. */
const CONTEXT = 40;
/** Longer excerpts are cut. */
const MAX_EXCERPT = 600;
/** The browser gets no more than this of one text. */
const MAX_FULL = 20_000;
/** A comparison that takes longer would hold up the page. */
const TIMEOUT_MS = 200;

/** Leaving out less than this is not worth a button to show it. */
const MIN_LEFT_OUT = 40;

function compare(before: string, after: string): TextPart[] {
  const parts = diffWordsWithSpace(before, after, { timeout: TIMEOUT_MS });
  // Too different to compare: the whole texts.
  if (!parts)
    return [
      { kind: "removed", text: before },
      { kind: "added", text: after },
    ];
  return parts.map(({ value, added, removed }) => ({
    kind: added ? "added" : removed ? "removed" : "same",
    text: value,
  }));
}

/** Leaves out the middle of what did not change, or all but one end. */
function shorten(text: string, isFirst: boolean, isLast: boolean): string {
  const kept = (isFirst ? 0 : CONTEXT) + (isLast ? 0 : CONTEXT);
  if (text.length - kept < MIN_LEFT_OUT) return text;
  // Not in the middle of a word.
  const start = isFirst ? "" : text.slice(0, CONTEXT).replace(/\s+\S*$/, " ");
  const end = isLast ? "" : text.slice(-CONTEXT).replace(/^\S*\s+/, " ");
  return `${start}…${end}`;
}

function toExcerpt(parts: readonly TextPart[]): TextPart[] {
  const excerpt: TextPart[] = [];
  let left = MAX_EXCERPT;
  for (const [index, { kind, text }] of parts.entries()) {
    const short =
      kind === "same" && parts.length > 1
        ? shorten(text, index === 0, index === parts.length - 1)
        : text;
    if (short.length > left) {
      excerpt.push({ kind, text: `${short.slice(0, left)} …` });
      break;
    }
    excerpt.push({ kind, text: short });
    left -= short.length;
  }
  return excerpt;
}

const lengthOf = (parts: readonly TextPart[]) =>
  parts.reduce((sum, { text }) => sum + text.length, 0);

/**
 * Compares two versions of a text word by word. `null` stands for no text: a
 * first version has only parts that are the `same`, because nothing in it is
 * different from before.
 */
export function diffText(
  before: string | null,
  after: string | null,
): TextDiff {
  const parts: TextPart[] =
    before === null
      ? [{ kind: "same", text: after ?? "" }]
      : after === null
        ? [{ kind: "removed", text: before }]
        : compare(before, after);
  const excerpt = toExcerpt(parts);
  const isWhole =
    excerpt.length === parts.length &&
    excerpt.every(({ text }, index) => text === parts[index].text);
  return {
    excerpt,
    full: isWhole || lengthOf(parts) > MAX_FULL ? null : parts,
  };
}
