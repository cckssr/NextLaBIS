// Mock data provider for projects
// This will be replaced with real openBIS API calls in Phase 2

import { collectionOverviewMock } from "@/lib/mocks/mockCollection";
import { spaceOverviewMock } from "@/lib/mocks/mockSpace";
import type { ProjectOverview } from "./model";

/**
 * Get the project page data by project permId.
 * Phase 1: Only QD_CHAR_2024 has collections in the mocks
 * Phase 2: Will fetch from openBIS API
 *
 * @param projectPermId The permId of the project
 * @returns The project with its collections, or null if not found
 */
export function getProjectOverviewMock(
  projectPermId: string,
): ProjectOverview | null {
  const project = spaceOverviewMock
    .flatMap((overview) => overview.projects)
    .find((p) => p.permId === projectPermId);
  if (!project) return null;
  return {
    project,
    collections:
      projectPermId === collectionOverviewMock.project.permId
        ? collectionOverviewMock.collections
        : [],
  };
}
