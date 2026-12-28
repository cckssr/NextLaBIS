/**
 * Every entity the mock providers can find: SPACE_ONE and its neighbours, the
 * lab stock that properties point to, and the special shapes of
 * `entityShapes/`. Pages, breadcrumbs and links all read from here.
 */
import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import type {
  EntityRef,
  OpenbisCollection,
  OpenbisDataset,
  OpenbisFile,
  OpenbisObject,
  OpenbisProject,
} from "@/lib/model/OpenBISModel";
import {
  afsFiles,
  allDatasetShapes,
  allObjectShapes,
  archiveContent,
  collectionOldRuns,
  serverCapabilities,
} from "./entityShapes/entityShapeCases";
import {
  changedParents,
  createdCollections,
  createdObjects,
  createdProjects,
  withMockChanges,
} from "./createdEntities";
import { refTo } from "./entityBuilders";
import { qdCharCollections } from "./mockCollection";
import { allObjectsFlat } from "./mockCollectionObjects";
import { datasetsMock } from "./mockDatasets";
import { labStockObjects, labStockContent } from "./mockLabStock";
import { mockSpaceContents, type MockSpaceContent } from "./mockSpace";

/** The server the mock data stands for. */
const mockServer: ServerCapabilities = serverCapabilities.openbis7;

export const allMockSpaces: MockSpaceContent[] = [
  ...mockSpaceContents,
  labStockContent,
  archiveContent,
];

export const allMockProjects = allMockSpaces.flatMap(
  ({ projects }) => projects,
);

export const allMockCollections: OpenbisCollection[] = [
  ...qdCharCollections,
  collectionOldRuns,
];

/** The mock spaces, as the user froze them. */
export function getMockSpaces(): MockSpaceContent[] {
  return allMockSpaces.map((content) => ({
    ...content,
    space: withMockChanges(content.space),
  }));
}

/**
 * The mock projects and those the user created since the server started, as the
 * user changed them.
 */
export function getMockProjects(): OpenbisProject[] {
  return [...allMockProjects, ...createdProjects].map(withMockChanges);
}

/** The same for collections. */
export function getMockCollections(): OpenbisCollection[] {
  return [...allMockCollections, ...createdCollections].map(withMockChanges);
}

const objects = [
  ...new Set([...allObjectsFlat, ...allObjectShapes, ...labStockObjects]),
];

/**
 * The mocks state only parents and containers. Children and components follow
 * from them, so both ends of a relation always agree.
 */
function withOtherEnds(all: readonly OpenbisObject[]): OpenbisObject[] {
  const children = new Map<string, EntityRef<"OBJECT">[]>();
  const components = new Map<string, EntityRef<"OBJECT">[]>();
  const add = (map: typeof children, key: string, object: OpenbisObject) =>
    map.set(key, [...(map.get(key) ?? []), refTo(object)]);
  for (const object of all) {
    for (const { permId } of object.parents ?? []) {
      add(children, permId, object);
    }
    if (object.container) add(components, object.container.permId, object);
  }
  return all.map((object) => ({
    ...object,
    children: children.get(object.permId) ?? [],
    components: components.get(object.permId) ?? [],
  }));
}

export const allMockObjects = withOtherEnds(objects);

/** The same for objects, with the links the user changed. */
export function getMockObjects(): OpenbisObject[] {
  const hasSameLinks = createdObjects.length === 0 && changedParents.size === 0;
  const all = hasSameLinks
    ? allMockObjects
    : withOtherEnds(
        [...objects, ...createdObjects].map((object) => ({
          ...object,
          parents: changedParents.get(object.permId) ?? object.parents,
        })),
      );
  return all.map(withMockChanges);
}

const datasets = [...datasetsMock, ...allDatasetShapes];

/** Here the mocks state parents and components, see `allMockObjects`. */
export const allMockDatasets: OpenbisDataset[] = datasets.map((dataset) => ({
  ...dataset,
  children: datasets
    .filter((d) => d.parents?.some((p) => p.permId === dataset.permId))
    .map(refTo),
  containers: datasets
    .filter((d) => d.components?.some((c) => c.permId === dataset.permId))
    .map(refTo),
}));

/** The same, as the user changed them. */
export const getMockDatasets = (): OpenbisDataset[] =>
  allMockDatasets.map(withMockChanges);

/**
 * Files stored directly on an object or collection, without folders; `null`
 * if the server has no such files.
 */
export function getMockFiles(ownerPermId: string): OpenbisFile[] | null {
  if (!mockServer.afs) return null;
  return afsFiles.filter((f) => f.ownerPermId === ownerPermId && !f.directory);
}
