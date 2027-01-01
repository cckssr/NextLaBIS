/** Reviver with the text of the value, which TypeScript does not know yet. */
type ParseWithSource = (
  text: string,
  reviver: (
    key: string,
    value: unknown,
    context: { source?: string },
  ) => unknown,
) => unknown;

/** Finds whole numbers that may be too large, so that most texts parse fast. */
const LONG_INTEGER = /[[,:]\s*-?\d{16,}\s*[,\]}]/;

/**
 * Parses JSON of openBIS. A Java long can be larger than the numbers
 * JavaScript stores exactly (2^53). `JSON.parse` would change its last digits,
 * so such a number becomes its text, a form every codec reads.
 */
export function parseJson(text: string): unknown {
  if (!LONG_INTEGER.test(text)) return JSON.parse(text);
  return (JSON.parse as ParseWithSource)(text, (_key, value, { source }) =>
    typeof value === "number" &&
    !Number.isSafeInteger(value) &&
    source !== undefined &&
    /^-?\d+$/.test(source)
      ? source
      : value,
  );
}
