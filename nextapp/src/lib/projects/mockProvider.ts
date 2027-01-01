// Mock data provider for projects
// This will be replaced with real openBIS API calls in Phase 2

import { firstPageOf } from "@/lib/entities/entityList";
import { getObjectListMock } from "@/lib/entities/entityListMock";
import { getMockCollections, getMockProjects } from "@/lib/mocks/mockEntities";
import {
  getMockDraftKey,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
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
    objects: getObjectListMock(
      firstPageOf({
        kind: "OBJECT",
        place: { kind: "PROJECT", id: projectPermId },
      }),
    ),
  };
}
