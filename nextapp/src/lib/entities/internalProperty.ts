import type {
  PropertyAssignment,
  RawPropertyValue,
  RawPropertyValues,
} from "@/lib/properties/model";

/**
 * The value of a property that openBIS itself defines. Its code starts with
 * `$` on openBIS 20.10 and not on 7. The first one the type has counts,
 * because on 20.10 a lab can have a property `NAME` of its own next to
 * `$NAME`.
 *
 * @param code Code on openBIS 7, e.g. `NAME`
 * @param assignments Property assignments of the entity's type
 * @param properties Stored values of the entity
 */
export function getInternalProperty(
  code: string,
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
): RawPropertyValue | undefined {
  const present = ["$" + code, code].find((candidate) =>
    assignments.some(({ propertyType }) => propertyType.code === candidate),
  );
  return present === undefined ? undefined : properties[present];
}
