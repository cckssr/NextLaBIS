/** Rules of openBIS for the code of an object. */

/** openBIS stores codes in uppercase, so the user sees that while typing. */
export function normalizeObjectCode(input: string): string {
  return input.trim().toUpperCase();
}

/** Why openBIS would reject the code, or `null`. An empty one is generated. */
export function validateObjectCode(code: string): string | null {
  return /^[A-Z0-9_.-]*$/.test(code)
    ? null
    : "Use only letters without accents, digits, “_”, “-”, and “.”";
}
