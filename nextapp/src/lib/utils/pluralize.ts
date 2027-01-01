/**
 * Formats a count with its noun in the matching grammatical number.
 *
 * @param n - Number of items
 * @param singular - Noun used for exactly one item
 * @param plural - Noun used otherwise (default: singular + "s")
 * @returns Text such as `1 project` or `3 projects`
 */
export function formatCount(
  n: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
