import { getObjectOverviewMock } from "./mockProvider";
import type { ObjectOverview } from "./model";

/**
 * Fetch an object with its property values and the assignments of its type.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param permId - The permId of the object
 * @returns The object overview, or null if there is no such object
 */
export async function getObjectOverview(
  permId: string,
): Promise<ObjectOverview | null> {
  // Phase 1: Use mock data
  return getObjectOverviewMock(permId);
}
