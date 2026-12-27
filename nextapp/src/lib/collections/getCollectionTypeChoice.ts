import type { EntityTypeChoice } from "@/lib/entities/newEntity";
import { assertMockData } from "@/lib/mocks/assertMockData";
import { getCollectionTypeChoiceMock } from "./newCollectionProvider";

/**
 * Fetch the types a new collection can have, and which of them the project
 * uses already.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param projectId permId of a project. One that is unknown or takes no
 *   collections counts as none.
 */
export async function getCollectionTypeChoice(
  projectId?: string,
): Promise<EntityTypeChoice> {
  // Phase 1: Use mock data
  assertMockData();
  return getCollectionTypeChoiceMock(projectId);
}
