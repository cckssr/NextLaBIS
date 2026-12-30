import { toPlainText } from "@/lib/richText/richTextValue";
import type { SearchHit, SearchMatch } from "./model";

/** Entries in the list of results. */
export const MAX_HITS = 8;

/** Length of the text shown from a long value, and of what precedes the match. */
const EXCERPT_LENGTH = 160;
const EXCERPT_LEAD = 24;

const includes = (text: string, word: string) =>
  text.toLowerCase().includes(word.toLowerCase());

/** A long value from shortly before the first word it contains, on one line. */
function toExcerpt(value: string, words: readonly string[]): string {
  const text = toPlainText(value).replace(/\s+/g, " ").trim();
  const positions = words
    .map((word) => text.toLowerCase().indexOf(word.toLowerCase()))
    .filter((position) => position >= 0);
  const first = positions.length > 0 ? Math.min(...positions) : 0;
  // From the start of a word, unless the match is near the start anyway.
  const start =
    first <= EXCERPT_LEAD ? 0 : text.indexOf(" ", first - EXCERPT_LEAD) + 1;
  const end = start + EXCERPT_LENGTH;
  return [start > 0 && "…", text.slice(start, end), end < text.length && "…"]
    .filter(Boolean)
    .join("");
}

/**
 * Why an entity was found, see `SearchHit.match`.
 *
 * @param values The values that contain the words, or all that were searched
 */
export function findMatch(
  hit: Omit<SearchHit, "match">,
  values: readonly SearchMatch[],
  words: readonly string[],
): SearchHit["match"] {
  const { code, name, typeCode = "", place } = hit;
  const shown = [code, name ?? "", typeCode, place, ...idsOf(hit)];
  const hidden = words.filter(
    (word) => !shown.some((text) => includes(text, word)),
  );
  if (hidden.length === 0) return null;
  const countIn = (text: string) =>
    hidden.filter((word) => includes(text, word)).length;
  const [best] = values
    .map(({ label, text }) => ({ label, text, count: countIn(text) }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  if (best) return { label: best.label, text: toExcerpt(best.text, hidden) };
  // openBIS also finds other forms of an English word, e.g. "dot" for "dots".
  const [first] = values;
  if (!first) return "elsewhere";
  return values.some(({ text }) => shown.includes(text))
    ? null
    : { label: first.label, text: toExcerpt(first.text, hidden) };
}

/** The texts that name only this entity. */
export const idsOf = ({
  permId,
  place,
  code,
  identifier = `${place}/${code}`,
}: Omit<SearchHit, "match">) => [permId, identifier];

/** The lower, the better the text fits to what names the entity. */
function rankOf(
  hit: SearchHit,
  text: string,
  words: readonly string[],
): number {
  const { code, name } = hit;
  const names = [code, name ?? ""].map((value) => value.toLowerCase());
  // Without the quotes around a text.
  const query = (words.length === 1 ? words[0] : text.trim()).toLowerCase();
  const ids = idsOf(hit).map((id) => id.toLowerCase());
  if ([...names, ...ids].includes(query)) return 0;
  if (names.some((value) => value.startsWith(query))) return 1;
  if (words.every((word) => names.some((value) => includes(value, word))))
    return 2;
  return 3;
}

/**
 * Puts entities that are named like the text first; the others keep their
 * order. Each entity is there only once, as it was found first.
 */
export function rankHits(
  hits: readonly SearchHit[],
  text: string,
  words: readonly string[],
): SearchHit[] {
  const byKey = new Map<string, SearchHit>();
  for (const hit of hits) {
    // On openBIS 20.10, a project and a collection can have the same permId.
    const key = `${hit.kind}:${hit.permId}`;
    if (!byKey.has(key)) byKey.set(key, hit);
  }
  return [...byKey.values()]
    .map((hit) => ({ hit, rank: rankOf(hit, text, words) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ hit }) => hit);
}

/** Whether the text is the code, permId, or identifier of the hit. */
export const isExactHit = (hit: SearchHit, text: string) =>
  [hit.code, ...idsOf(hit)].some(
    (id) => id.toLowerCase() === text.trim().toLowerCase(),
  );

/** Where an entity is, from its own identifier. */
export const placeOfIdentifier = (identifier: string) =>
  identifier.slice(0, Math.max(0, identifier.lastIndexOf("/")));
