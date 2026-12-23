import { getSpaceOverviewMock } from "./mockProvider";
import { SpaceOverview } from "./model";

/**
 * Fetch complete space overview data.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param spaceCode The code of the space to fetch
 * @returns Space overview data, or `null` if the space does not exist
 */
export async function getSpaceOverview(
  spaceCode: string,
): Promise<SpaceOverview | null> {
  // Phase 1: Use mock data
  return getSpaceOverviewMock(spaceCode);
}
