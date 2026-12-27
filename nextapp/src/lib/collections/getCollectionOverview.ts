import { cache } from "react";

import { getCollectionOverviewMock } from "./mockProvider";
import { CollectionOverview } from "./model";
import { assertMockData } from "@/lib/mocks/assertMockData";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";

/**
 * Fetch the collection page data: the collection with its properties, objects,
 * datasets and files.
 * Cached per request: the page and its title load it once.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param collectionPermId The permId of the collection to fetch
 * @returns Collection overview data, or `null` if the collection does not exist
 */
export const getCollectionOverview = cache(
  async (
    collectionPermId: OpenbisPermId,
  ): Promise<CollectionOverview | null> => {
    // Phase 1: Use mock data
    assertMockData();
    return getCollectionOverviewMock(collectionPermId);
  },
);
