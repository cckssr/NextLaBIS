import type { ObjectTypeOption } from "@/lib/objects/model";

export interface FoundObjectType {
  type: ObjectTypeOption;
  /**
   * Property the search found it by, if code and description of the type do
   * not say why. With `showCode`, its label alone does not say it either.
   */
  matchedProperty?: { label: string; code: string; showCode: boolean };
}

/**
 * Object types in which every typed word occurs, in the code, the
 * description, or the label or code of a property: someone who does not know the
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
  // `QUANTUM_DOT_SAMPLE` is also found as "quantum dot".
  const codeText = (code: string) => `${code} ${code.replaceAll("_", " ")}`;

  const byName: FoundObjectType[] = [];
  const byProperty: FoundObjectType[] = [];
  for (const type of types) {
    if (hasAll(`${codeText(type.code)} ${type.description ?? ""}`)) {
      byName.push({ type });
      continue;
    }
    const byLabel = type.properties.find(({ label }) => hasAll(label));
    const property =
      byLabel ??
      type.properties.find(({ label, code }) =>
        hasAll(`${label} ${codeText(code)}`),
      );
    if (property) {
      byProperty.push({
        type,
        matchedProperty: { ...property, showCode: !byLabel },
      });
    }
  }
  return [...byName, ...byProperty];
}
