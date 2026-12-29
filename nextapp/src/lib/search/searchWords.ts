/** Letters or digits a search needs; fewer match almost everything. */
export const MIN_SEARCH_LENGTH = 2;

/** openBIS runs a search per word, also after the browser has given up. */
export const MAX_WORDS = 6;

/** Longer than any code or name; the rest would only cost time. */
export const MAX_SEARCH_LENGTH = 200;

/**
 * The words of a search text, each of which has to match.
 *
 * Quotes, brackets, and other signs around a word are left out, as nobody means
 * them; a slash at the start belongs to an identifier. The backslash is left
 * out everywhere: the full-text search of openBIS cannot read it and fails.
 *
 * @returns No words if the text is too short to search for
 */
export function parseSearchWords(text: string): string[] {
  const words = splitWords(text).slice(0, MAX_WORDS);
  return words.join("").length < MIN_SEARCH_LENGTH ? [] : words;
}

/** The text has more words than are searched for. */
export const hasTooManyWords = (text: string) =>
  splitWords(text).length > MAX_WORDS;

function splitWords(text: string): string[] {
  const words = text
    .slice(0, MAX_SEARCH_LENGTH)
    .replace(/[\\\p{Cc}]/gu, " ")
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}/]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);
  return [...new Set(words)];
}
