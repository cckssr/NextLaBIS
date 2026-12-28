// Mock data provider for spaces
// This will be replaced with real openBIS API calls in Phase 2

import {
  getMockSpaces,
  getMockObjects,
  getMockProjects,
} from "@/lib/mocks/mockEntities";
import {
  getMockDraftKey,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type { SpaceOverview } from "./model";

/**
 * Get the space page data by space code.
 * Phase 1: Looks the space up in mockEntities.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param spaceCode The code of the space
 * @returns The space with its projects and the objects without a project, or
 *   null if not found
 */
export function getSpaceOverviewMock(spaceCode: string): SpaceOverview | null {
  const content = getMockSpaces().find(({ space }) => space.code === spaceCode);
  if (!content) return null;
  return {
    space: content.space,
    canEdit: true,
    canCreate: true,
    draftKey: getMockDraftKey(content.space),
    projects: getMockProjects().filter(
      (p) => p.space?.permId === content.space.permId,
    ),
    objects: getMockObjects()
      .filter(
        (o) =>
          o.space?.permId === content.space.permId &&
          !o.project &&
          !o.collection,
      )
      .map(withMockName),
  };
}
