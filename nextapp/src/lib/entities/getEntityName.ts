import type {
  PropertyAssignment,
  RawPropertyValues,
} from "../properties/model";

/**
 * Codes of the property that holds the name of an entity: `$NAME` on openBIS
 * 20.10, `NAME` on 7. The first one the type has counts, because on 20.10 a
 * lab can have a property `NAME` of its own next to `$NAME`.
 */
const NAME_CODES = ["$NAME", "NAME"];

/**
 * The name of an entity, or `null` if it has none; pages show the code then.
 *
 * @param assignments Property assignments of the entity's type
 * @param properties Stored values of the entity
 */
export function getEntityName(
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
): string | null {
  const code = NAME_CODES.find((nameCode) =>
    assignments.some(({ propertyType }) => propertyType.code === nameCode),
  );
  const value = code === undefined ? undefined : properties[code];
  return typeof value === "string" ? value.trim() || null : null;
}
