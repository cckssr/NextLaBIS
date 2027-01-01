/** Letters or digits a search needs; fewer match almost everything. */
export const MIN_SEARCH_LENGTH = 2;

/** openBIS runs a search per word, also after the browser has given up. */
export const MAX_WORDS = 6;

/** Longer than any code or name; the rest would only cost time. */
export const MAX_SEARCH_LENGTH = 200;

/**
 * The words of a search text, each of which has to match. What is in quotes is
 * one of them, exactly as it is: `"quantum dot"`.
 *
 * Brackets, a single quote, and other signs around a word are left out, as nobody means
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

/** Without the signs around it. */
const trimSigns = (word: string) =>
  word.replace(/^[^\p{L}\p{N}/]+|[^\p{L}\p{N}]+$/gu, "");

/**
 * Not something in quotes that only a search for exactly this text finds: other
 * searches read several words as alternatives, and leave out signs.
 */
export const isPlainWord = (word: string) =>
  word === trimSigns(word) && !/[\s\\]/.test(word);

/** The only search that the full-text search of openBIS is good for. */
export const isSingleWord = (words: readonly string[]) =>
  words.length === 1 && isPlainWord(words[0]);

/** Also the quotes that a phone or a text editor writes. Not `5" and 6"`. */
const QUOTED = /(?<![\p{L}\p{N}])["“”„«]([^"“”„«»]+)["“”»](?![\p{L}\p{N}])/gu;

function splitWords(text: string): string[] {
  const line = text.slice(0, MAX_SEARCH_LENGTH).replace(/[\s\p{Cc}]+/gu, " ");
  // Every second part was in quotes.
  const words = line.split(QUOTED).flatMap((part, index) => {
    if (index % 2 === 0) return part.split(/[\s\\]+/).map(trimSigns);
    return /[\p{L}\p{N}]/u.test(part) ? part.trim() : [];
  });
  return [...new Set(words.filter(Boolean))];
}
