/** The fields that a condition can be about, in the order of the list. */
import type { PropertyAssignment } from "@/lib/properties/model";
import type { KindProperties } from "../model";
import { toPropertyField, type FilterField } from "../searchFilters";
import type { QueryGroup } from "./queryTree";

export function toKindProperties(
  types: readonly { code: string; assignments: PropertyAssignment[] }[],
): KindProperties {
  const all = types.flatMap(({ assignments }) =>
    assignments.map(({ propertyType }) => propertyType),
  );
  return {
    propertyTypes: [...new Map(all.map((type) => [type.code, type])).values()],
    codesOfType: Object.fromEntries(
      types.map(({ code, assignments }) => [
        code,
        assignments.map(({ propertyType }) => propertyType.code),
      ]),
    ),
  };
}

/** The types that a group is about; those of related entities are others. */
export const typesIn = ({ items }: QueryGroup): string[] =>
  items.flatMap((item) => {
    if (item.isOff) return [];
    if (item.type === "group") return item.relation ? [] : typesIn(item);
    return item.field === "type" && !item.isNot ? item.values : [];
  });

/** All properties once they are loaded, in addition to the fields there are. */
export function withProperties(
  fields: readonly FilterField[],
  properties: KindProperties | undefined,
): FilterField[] {
  const known = new Set(fields.map(({ id }) => id));
  const others = (properties?.propertyTypes ?? [])
    .flatMap((propertyType) => toPropertyField({ propertyType }))
    .filter(({ id }) => !known.has(id));
  return [...fields, ...others];
}

export interface FieldGroup {
  group: string;
  fields: FilterField[];
}

/** The fields under headings, the properties of the chosen types first. */
export function groupFields(
  fields: readonly FilterField[],
  properties: KindProperties | undefined,
  types: readonly string[],
): FieldGroup[] {
  const ofTypes = new Set(
    types.flatMap((type) => properties?.codesOfType[type] ?? []),
  );
  const isChosen = ({ propertyType }: FilterField) =>
    propertyType !== undefined && ofTypes.has(propertyType.code);
  const byLabel = (a: FilterField, b: FilterField) =>
    a.label.localeCompare(b.label);
  return [
    { group: "General", fields: fields.filter((f) => !f.propertyType) },
    {
      group: `Properties of ${types.join(", ")}`,
      fields: fields.filter(isChosen).sort(byLabel),
    },
    {
      group: ofTypes.size > 0 ? "Other properties" : "Properties",
      fields: fields
        .filter((f) => f.propertyType && !isChosen(f))
        .sort(byLabel),
    },
  ].filter((group) => group.fields.length > 0);
}
