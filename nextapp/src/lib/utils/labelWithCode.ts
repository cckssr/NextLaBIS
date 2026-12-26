/** Tooltip of an entity that is shown by its name: the name with its code. */
export function labelWithCode(label: string, code: string): string {
  return label === code ? code : `${label} (${code})`;
}
