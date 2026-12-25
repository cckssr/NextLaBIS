import type { ObjectTypeOption } from "@/lib/objects/model";

export interface FoundObjectType {
  type: ObjectTypeOption;
  /** Property the search found it by, if code and description do not say why. */
  matchedProperty?: string;
}

/**
 * Object types in which every typed word occurs, in the code, the
 * description, or the label of a property: someone who does not know the
 * types can look for what they want to write down. Types found by code or
 * description come first.
 */
export function filterObjectTypes(
  types: readonly ObjectTypeOption[],
  search: string,
): FoundObjectType[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const hasAll = (text: string) =>
    words.every((word) => text.toLowerCase().includes(word));

  const byName: FoundObjectType[] = [];
  const byProperty: FoundObjectType[] = [];
  for (const type of types) {
    // `QUANTUM_DOT_SAMPLE` is also found as "quantum dot".
    const name = `${type.code} ${type.code.replaceAll("_", " ")} ${type.description ?? ""}`;
    const matchedProperty = type.propertyLabels.find(hasAll);
    if (hasAll(name)) byName.push({ type });
    else if (matchedProperty) byProperty.push({ type, matchedProperty });
  }
  return [...byName, ...byProperty];
}
