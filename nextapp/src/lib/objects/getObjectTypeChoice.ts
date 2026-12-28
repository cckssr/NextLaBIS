import type { EntityTypeChoice } from "@/lib/entities/newEntity";
import { assertMockData } from "@/lib/mocks/assertMockData";
import { getObjectTypeChoiceMock } from "./newObjectProvider";

/**
 * Fetch the object types a new object can have, and which of them the place
 * uses already.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param placeId permId of a project or collection. One that is unknown or
 *   takes no objects counts as none.
 * @param parentId permId of the object the new one is made from; the same
 *   applies if it takes no children
 */
export async function getObjectTypeChoice(
  placeId?: string,
  parentId?: string,
): Promise<EntityTypeChoice> {
  // Phase 1: Use mock data
  assertMockData();
  return getObjectTypeChoiceMock(placeId, parentId);
}
