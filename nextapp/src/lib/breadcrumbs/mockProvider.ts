// Mock data provider for breadcrumbs
// This will be replaced with real openBIS API calls in Phase 2

import { collectionOverviewMock } from "@/lib/mocks/mockCollection";
import { allObjectsFlat } from "@/lib/mocks/mockCollectionObjects";
import { datasetsMock } from "@/lib/mocks/mockDatasets";
import { spaceOverviewMock } from "@/lib/mocks/mockSpace";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";
import type { Crumb } from "./model";

function crumb(kind: OpenbisEntityKind, id: string, code: string): Crumb {
  return { kind, id, label: code, href: entityHref(kind, id) };
}

function spaceTrail(spaceCode: string): Crumb[] {
  const known = spaceOverviewMock.some((o) => o.space.code === spaceCode);
  return known ? [crumb("SPACE", spaceCode, spaceCode)] : [];
}

function projectTrail(permId: string): Crumb[] {
  // spaceOverviewMock lists the projects of every space; the SPACE_ONE
  // projects share their permIds with projectOverviewMock.
  for (const overview of spaceOverviewMock) {
    const project = overview.projects.find((p) => p.permId === permId);
    if (project) {
      return [
        ...spaceTrail(overview.space.code),
        crumb("PROJECT", project.permId, project.code),
      ];
    }
  }
  return [];
}

function collectionTrail(permId: string): Crumb[] {
  const collection = collectionOverviewMock.collections.find(
    (c) => c.permId === permId,
  );
  if (!collection) return [];
  return [
    ...projectTrail(collectionOverviewMock.project.permId),
    crumb("COLLECTION", collection.permId, collection.code),
  ];
}

function objectTrail(permId: string): Crumb[] {
  const object = allObjectsFlat.find((o) => o.permId === permId);
  if (!object) return [];
  // The object mocks reference their collection by code.
  const collection = collectionOverviewMock.collections.find(
    (c) => c.code === object.collectionIdentifier,
  );
  return [
    ...(collection ? collectionTrail(collection.permId) : []),
    crumb("OBJECT", object.permId, object.code),
  ];
}

function datasetTrail(permId: string): Crumb[] {
  const dataset = datasetsMock.find((d) => d.permId === permId);
  if (!dataset) return [];
  // The dataset mocks reference their object by code.
  const object = allObjectsFlat.find(
    (o) => o.code === dataset.objectIdentifier,
  );
  return [
    ...(object ? objectTrail(object.permId) : []),
    crumb("DATASET", dataset.permId, dataset.code),
  ];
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
