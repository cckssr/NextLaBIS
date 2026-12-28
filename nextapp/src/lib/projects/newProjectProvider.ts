// Mock data provider for creating projects
// This will be replaced with real openBIS API calls in Phase 2

import {
  normalizeEntityCode,
  takenCodeError,
  validateEntityCode,
} from "@/lib/entities/entityCode";
import type { EntityCreationResult } from "@/lib/entities/newEntity";
import { commonUsers } from "@/lib/mocks/commonUsers";
import { createdProjects, nextPermId } from "@/lib/mocks/createdEntities";
import { mockProject } from "@/lib/mocks/entityBuilders";
import { getMockProjects, getMockSpaces } from "@/lib/mocks/mockEntities";
import { toPlace } from "@/lib/mocks/newEntityChecks";
import { toPlaceId } from "@/lib/utils/entityHref";
import type { NewProject, ProjectCreation } from "./model";

/** Where a project can be created, or moved to. */
export const openSpaces = () =>
  getMockSpaces().filter((space) => !space.frozenForProjects);

const findSpace = (id: string | undefined) =>
  openSpaces().find((space) => toPlaceId(space) === id);

/** See `getNewProject`. */
export function getNewProjectMock(spaceId?: string): NewProject {
  const space = findSpace(spaceId);
  return {
    spaces: openSpaces().map(toPlace),
    space: space ? toPlace(space) : null,
  };
}

/** Checks what openBIS checks, then keeps the project, see `createEntity`. */
export function createProjectMock(
  creation: ProjectCreation,
): EntityCreationResult {
  const space = findSpace(creation.placeId);
  if (!space) {
    return { ok: false, formError: "The space is frozen or does not exist." };
  }
  const code = normalizeEntityCode(creation.code);
  const isTaken = getMockProjects().some(
    (p) => p.space?.permId === space.permId && p.code === code,
  );
  const codeError = !code
    ? "Required"
    : (validateEntityCode(code) ??
      (isTaken ? takenCodeError("PROJECT", code) : undefined));
  if (codeError) return { ok: false, codeError };

  const now = new Date();
  const project = mockProject(space, {
    permId: nextPermId(now),
    code,
    description: creation.description,
    registrator: commonUsers.johnDoe,
    modifier: commonUsers.johnDoe,
    registrationDate: now,
    modificationDate: now,
  });
  createdProjects.push(project);
  return { ok: true, permId: project.permId, code };
}
