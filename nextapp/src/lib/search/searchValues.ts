import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import type { SearchMatch } from "./model";

/** The values of the properties, as openBIS searches them. */
export function toSearchValues(
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
): SearchMatch[] {
  return assignments.flatMap(({ propertyType }) => {
    const { code, label, vocabularyTerms = [] } = propertyType;
    return [properties[code] ?? []].flat(2).flatMap((value) => {
      const text = String(value);
      const term = vocabularyTerms.find((t) => t.code === text);
      return (term ? [term.label, text] : [text]).map((t) => ({
        label,
        text: t,
      }));
    });
  });
}
