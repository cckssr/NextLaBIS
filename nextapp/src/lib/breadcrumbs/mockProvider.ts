// Mock data provider for breadcrumbs
// This will be replaced with real openBIS API calls in Phase 2

import { collectionOverviewMock } from "@/lib/mocks/mockCollection";
import { allMockDatasets, allMockObjects } from "@/lib/mocks/mockEntities";
import { spaceOverviewMock } from "@/lib/mocks/mockSpace";
import type {
  EntityRef,
  OpenbisEntityKind,
  Rel,
} from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";
import type { Crumb } from "./model";

/** One crumb per entity, from the top; levels an entity lacks are skipped. */
function trail(...refs: Rel<EntityRef>[]): Crumb[] {
  return refs
    .filter((ref) => ref != null)
    .map(({ kind, permId, code }) => ({
      kind,
      id: permId,
      label: code,
      href: entityHref(kind, permId),
    }));
}

function spaceTrail(code: string): Crumb[] {
  return trail(spaceOverviewMock.find((o) => o.space.code === code)?.space);
}

function projectTrail(permId: string): Crumb[] {
  const project = spaceOverviewMock
    .flatMap((overview) => overview.projects)
    .find((p) => p.permId === permId);
  return trail(project?.space, project);
}

function collectionTrail(permId: string): Crumb[] {
  const collection = collectionOverviewMock.collections.find(
    (c) => c.permId === permId,
  );
  if (!collection) return [];
  return [
    ...(collection.project ? projectTrail(collection.project.permId) : []),
    ...trail(collection),
  ];
}

/** Objects can lack a collection, a project or even a space. */
function objectTrail(permId: string): Crumb[] {
  const object = allMockObjects.find((o) => o.permId === permId);
  return trail(object?.space, object?.project, object?.collection, object);
}

/** Datasets belong to an object, a collection or both. */
function datasetTrail(permId: string): Crumb[] {
  const dataset = allMockDatasets.find((d) => d.permId === permId);
  if (!dataset) return [];
  const { object, collection } = dataset;
  const owner = object
    ? objectTrail(object.permId)
    : collection
      ? collectionTrail(collection.permId)
      : [];
  return [...owner, ...trail(dataset)];
}

/**
 * Resolve the breadcrumb trail of an entity from the mock hierarchy.
 * Phase 1: Walks the mock data in src/lib/mocks/
 * Phase 2: Replaced by openBIS API calls in getBreadcrumbs()
 *
 * @param kind - Entity kind of the current page
 * @param id - Space code for a space, permId for every other kind
 * @returns Trail from the space down to the entity, or an empty array when
 *   the entity is unknown
 */
export function getBreadcrumbsMock(
  kind: OpenbisEntityKind,
  id: string,
): Crumb[] {
  switch (kind) {
    case "SPACE":
      return spaceTrail(id);
    case "PROJECT":
      return projectTrail(id);
    case "COLLECTION":
      return collectionTrail(id);
    case "OBJECT":
      return objectTrail(id);
    case "DATASET":
      return datasetTrail(id);
  }
}
