import { assertMockData } from "@/lib/mocks/assertMockData";
import type { NewProject } from "./model";
import { getNewProjectMock } from "./newProjectProvider";

/**
 * Fetch what the form for a new project needs.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param spaceId permId of a space. One that is unknown or takes no projects
 *   counts as none.
 */
export async function getNewProject(spaceId?: string): Promise<NewProject> {
  // Phase 1: Use mock data
  assertMockData();
  return getNewProjectMock(spaceId);
}
