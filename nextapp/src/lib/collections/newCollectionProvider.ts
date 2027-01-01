// Mock data provider for creating collections
// This will be replaced with real openBIS API calls in Phase 2

import { toDraftKey } from "@/lib/drafts/draftKey";
import {
  normalizeEntityCode,
  takenCodeError,
  validateEntityCode,
} from "@/lib/entities/entityCode";
import type {
  EntityCreation,
  EntityCreationResult,
  EntityTypeChoice,
  NewEntity,
} from "@/lib/entities/newEntity";
import { commonUsers } from "@/lib/mocks/commonUsers";
import { getCreatableCollectionTypes } from "@/lib/mocks/creatableTypes";
import { createdCollections, nextPermId } from "@/lib/mocks/createdEntities";
import { mockCollection } from "@/lib/mocks/entityBuilders";
import { getMockCollections, getMockProjects } from "@/lib/mocks/mockEntities";
import {
  findPropertyErrors,
  toPlace,
  toTypeOption,
} from "@/lib/mocks/newEntityChecks";
import { allMockReferenceObjects } from "@/lib/mocks/objectTypes/mockObjectTypes";
import type { NewCollectionQuery } from "./model";
import { toPlaceId } from "@/lib/utils/entityHref";
import { collectionCodePrefix } from "./collectionCode";

/** Where a collection can be created, or moved to. */
export const openProjects = () =>
  getMockProjects().filter((project) => !project.frozenForCollections);

const findProject = (id: string | undefined) =>
  openProjects().find((project) => toPlaceId(project) === id);

const findType = (code: string | undefined) =>
  getCreatableCollectionTypes().find((type) => type.code === code);

/** See `getCollectionTypeChoice`. */
export function getCollectionTypeChoiceMock(
  projectId?: string,
): EntityTypeChoice {
  const project = findProject(projectId);
  const typesInProject = getMockCollections()
    .filter((c) => project && c.project?.permId === project.permId)
    .map((c) => c.type.code);
  return {
    kind: "COLLECTION",
    place: project ? toPlace(project) : null,
    types: getCreatableCollectionTypes().map((type) =>
      toTypeOption(type, typesInProject, false),
    ),
  };
}

/** See `getNewCollection`. */
export function getNewCollectionMock({
  typeCode,
  projectId,
}: NewCollectionQuery): NewEntity | null {
  const type = findType(typeCode);
  if (!type) return null;
  const project = findProject(projectId);
  return {
    kind: "COLLECTION",
    type: { code: type.code, description: type.description },
    assignments: type.assignments,
    properties: {},
    referenceObjects: allMockReferenceObjects,
    places: openProjects().map(toPlace),
    place: project ? toPlace(project) : null,
    source: null,
    draftKey: toDraftKey({
      instance: "mock",
      userId: commonUsers.johnDoe.userId,
      kind: "COLLECTION",
      id: { draftId: type.code },
    }),
  };
}

/** Checks what openBIS checks, then keeps the collection, see `createEntity`. */
export function createCollectionMock(
  creation: EntityCreation,
): EntityCreationResult {
  const type = findType(creation.typeCode);
  if (!type) return { ok: false, formError: "Unknown collection type." };
  const project = findProject(creation.placeId);
  if (!project) {
    return {
      ok: false,
      formError: "The project is frozen or does not exist.",
    };
  }

  const collections = getMockCollections();
  const codes = new Set(
    collections
      .filter((c) => c.project?.permId === project.permId)
      .map((c) => c.code),
  );
  let code = normalizeEntityCode(creation.code ?? "");
  for (let number = 1; !code; number++) {
    const next = `${collectionCodePrefix(project.code)}${number}`;
    if (!codes.has(next)) code = next;
  }
  const codeError =
    validateEntityCode(code) ??
    (codes.has(code) ? takenCodeError("COLLECTION", code) : undefined);
  const { properties } = creation;
  const propertyErrors = findPropertyErrors(
    type.assignments,
    properties,
    collections.filter((c) => c.type.code === type.code),
  );
  if (codeError || Object.keys(propertyErrors).length > 0) {
    return { ok: false, codeError, propertyErrors };
  }

  const now = new Date();
  const collection = mockCollection(project, {
    permId: nextPermId(now),
    code,
    type: { code: type.code, description: type.description },
    registrator: commonUsers.johnDoe,
    modifier: commonUsers.johnDoe,
    registrationDate: now,
    modificationDate: now,
  });
  createdCollections.push({ ...collection, properties });
  return { ok: true, permId: collection.permId, code };
}
