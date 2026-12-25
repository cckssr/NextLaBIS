import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import { getInternalProperty } from "./internalProperty";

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
  const value = getInternalProperty("NAME", assignments, properties);
  return typeof value === "string" ? value.trim() || null : null;
}
