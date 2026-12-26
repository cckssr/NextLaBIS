import { cache } from "react";

import { assertMockData } from "@/lib/mocks/assertMockData";
import { getSpaceOverviewMock } from "./mockProvider";
import { SpaceOverview } from "./model";

/**
 * Fetch complete space overview data.
 * Cached per request: the page and its title load it once.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param spaceCode The code of the space to fetch
 * @returns Space overview data, or `null` if the space does not exist
 */
export const getSpaceOverview = cache(
  async (spaceCode: string): Promise<SpaceOverview | null> => {
    // Phase 1: Use mock data
    assertMockData();
    return getSpaceOverviewMock(spaceCode);
  },
);
