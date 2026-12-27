import { cache } from "react";

import { assertMockData } from "@/lib/mocks/assertMockData";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getDatasetOverviewMock } from "./mockProvider";
import type { DatasetOverview } from "./model";

/**
 * Fetch a dataset with its property values and the assignments of its type,
 * its relations and files.
 * Cached per request: the page and its title load it once.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param datasetPermId The permId of the dataset to fetch
 * @returns Dataset overview data, or `null` if the dataset does not exist
 */
export const getDatasetOverview = cache(
  async (datasetPermId: OpenbisPermId): Promise<DatasetOverview | null> => {
    // Phase 1: Use mock data
    assertMockData();
    return getDatasetOverviewMock(datasetPermId);
  },
);
