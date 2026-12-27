import { cache } from "react";

import { assertMockData } from "@/lib/mocks/assertMockData";
import { getObjectOverviewMock } from "./mockProvider";
import type { ObjectOverview } from "./model";

/**
 * Fetch an object with its property values and the assignments of its type,
 * its relations, datasets and files.
 * Cached per request: the page and its title load it once.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param permId - The permId of the object
 * @returns The object overview, or null if there is no such object
 */
export const getObjectOverview = cache(
  async (permId: string): Promise<ObjectOverview | null> => {
    // Phase 1: Use mock data
    assertMockData();
    return getObjectOverviewMock(permId);
  },
);
