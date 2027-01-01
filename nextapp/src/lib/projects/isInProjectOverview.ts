import { getInternalProperty } from "@/lib/entities/internalProperty";
import type { OpenbisObject } from "@/lib/model/OpenBISModel";
import { booleanCodec } from "@/lib/properties/codecs/booleanCodecs";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";

/**
 * Whether the page of a project lists this object of the project:
 *
 * - its own property *Show in project overview* is set, as in the openBIS
 *   ELN, or
 * - it is in no collection, so no other page would list it.
 *
 * @param object An object of the project; `collection` has to be loaded
 * @param assignments Property assignments of the object's type
 * @param properties Stored values of the object
 */
export function isInProjectOverview(
  { collection }: Pick<OpenbisObject, "collection">,
  assignments: readonly PropertyAssignment[],
  properties: RawPropertyValues,
): boolean {
  if (collection === null) return true;
  const flag = booleanCodec.parse(
    getInternalProperty("SHOW_IN_PROJECT_OVERVIEW", assignments, properties) ??
      null,
  );
  return flag.ok && flag.value === true;
}
