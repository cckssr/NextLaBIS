import { cache } from "react";

import { assertMockData } from "@/lib/mocks/assertMockData";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { getProjectOverviewMock } from "./mockProvider";
import type { ProjectOverview } from "./model";

/**
 * Fetch the project page data: the project, its collections and objects.
 * Cached per request: the page and its title load it once.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param projectPermId The permId of the project to fetch
 * @returns Project overview data, or `null` if the project does not exist
 */
export const getProjectOverview = cache(
  async (projectPermId: OpenbisPermId): Promise<ProjectOverview | null> => {
    // Phase 1: Use mock data
    assertMockData();
    return getProjectOverviewMock(projectPermId);
  },
);
