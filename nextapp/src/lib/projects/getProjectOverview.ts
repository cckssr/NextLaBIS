import type { OpenbisPermId } from "../model/OpenBISModel";
import { getProjectOverviewMock } from "./mockProvider";
import type { ProjectOverview } from "./model";

/**
 * Fetch the project page data: the project and its collections.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param projectPermId The permId of the project to fetch
 * @returns Project overview data, or `null` if the project does not exist
 */
export async function getProjectOverview(
  projectPermId: OpenbisPermId,
): Promise<ProjectOverview | null> {
  // Phase 1: Use mock data
  return getProjectOverviewMock(projectPermId);
}
