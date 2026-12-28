// Mock data provider for projects
// This will be replaced with real openBIS API calls in Phase 2

import {
  getMockCollections,
  getMockObjects,
  getMockProjects,
} from "@/lib/mocks/mockEntities";
import {
  getMockDraftKey,
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import { isInProjectOverview } from "./isInProjectOverview";
import type { ProjectOverview } from "./model";

/**
 * Get the project page data by project permId.
 * Phase 1: Looks the project up in mockEntities.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param projectPermId The permId of the project
 * @returns The project with its collections and the objects its page lists,
 *   or null if not found
 */
export function getProjectOverviewMock(
  projectPermId: string,
): ProjectOverview | null {
  const project = getMockProjects().find((p) => p.permId === projectPermId);
  if (!project) return null;
  return {
    project,
    canEdit: true,
    canCreate: true,
    draftKey: getMockDraftKey(project),
    collections: getMockCollections()
      .filter((c) => c.project?.permId === projectPermId)
      .map(withMockName),
    objects: getMockObjects()
      .filter((object) => {
        if (object.project?.permId !== projectPermId) return false;
        const { assignments, properties } = getMockProperties(object);
        return isInProjectOverview(object, assignments, properties);
      })
      .map(withMockName),
  };
}
