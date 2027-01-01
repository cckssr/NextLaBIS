/** What of a type the text of a filter looks into. */
interface FilterableType {
  code: string;
  label?: string;
  description?: string;
  isInternal: boolean;
  usageCount?: number;
}

/** Which types a list shows, besides the text. */
export type TypeScope = "all" | "own" | "unused";

export const parseTypeScope = (value: string | null): TypeScope =>
  value === "own" || value === "unused" ? value : "all";

/**
 * The types in which every typed word occurs, in the code, the label, or the
 * description. `QUANTUM_DOT` is also found as "quantum dot".
 */
export function filterTypes<T extends FilterableType>(
  types: readonly T[],
  search: string,
  scope: TypeScope = "all",
): T[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return types.filter((type) => {
    if (scope === "own" && type.isInternal) return false;
    if (scope === "unused" && type.usageCount !== 0) return false;
    const { code, label = "", description = "" } = type;
    const text =
      `${code} ${code.replaceAll("_", " ")} ${label} ${description}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
