// Mock data provider for the dashboard
// This will be replaced with real openBIS API calls in Phase 2

import { createdSpaces } from "@/lib/mocks/createdEntities";
import {
  getMockCollections,
  getMockProjects,
  getMockSpaces,
} from "@/lib/mocks/mockEntities";
import { spaceDisplayDataMock } from "@/lib/mocks/mockSpaceDisplayData";
import type { OpenbisSpace } from "@/lib/model/OpenBISModel";
import { formatUserName } from "@/lib/utils/userFunctions";
import type { SpaceDisplayData } from "@/types/openbis";
import type { DashboardOverview } from "./model";

/** A space the user created, who is its administrator. */
function toDisplayData(space: OpenbisSpace): SpaceDisplayData {
  const projects = getMockProjects().filter(
    (project) => project.space?.permId === space.permId,
  );
  const projectIds = new Set(projects.map(({ permId }) => permId));
  return {
    code: space.code,
    description: space.description,
    modificationDate: space.modificationDate,
    modifiedBy: formatUserName(space.registrator),
    numberOfProjects: projects.length,
    numberOfCollections: getMockCollections().filter(
      ({ project }) => project && projectIds.has(project.permId),
    ).length,
    spaceRights: "ADMIN",
  };
}

/**
 * Get the dashboard data.
 * Phase 1: Returns the space view models from mockSpaceDisplayData.ts, and
 *   the spaces the user created
 * Phase 2: Will fetch from openBIS API
 *
 * @param maxSpaces How many spaces the page shows; all without it
 * @returns Dashboard overview data
 */
export function getDashboardOverviewMock(
  maxSpaces?: number,
): DashboardOverview {
  const codes = new Set(getMockSpaces().map(({ code }) => code));
  const spaces = [
    // The newest first.
    ...createdSpaces.map(toDisplayData).reverse(),
    ...spaceDisplayDataMock,
  ].filter(({ code }) => codes.has(code));
  return {
    spaces: spaces.slice(0, maxSpaces),
    total: spaces.length,
    canCreateSpace: true,
  };
}
