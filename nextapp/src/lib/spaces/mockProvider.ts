// Mock data provider for spaces
// This will be replaced with real openBIS API calls in Phase 2

import { firstPageOf } from "@/lib/entities/entityList";
import { getObjectListMock } from "@/lib/entities/entityListMock";
import { getMockSpaces, getMockProjects } from "@/lib/mocks/mockEntities";
import { getMockDraftKey } from "@/lib/mocks/mockEntityProperties";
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
  const space = getMockSpaces().find(({ code }) => code === spaceCode);
  if (!space) return null;
  return {
    space,
    canEdit: true,
    canCreate: true,
    draftKey: getMockDraftKey(space),
    projects: getMockProjects().filter((p) => p.space?.permId === space.permId),
    objects: getObjectListMock(
      firstPageOf({ kind: "OBJECT", place: { kind: "SPACE", id: spaceCode } }),
    ),
  };
}
