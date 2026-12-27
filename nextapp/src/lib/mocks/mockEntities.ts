/**
 * Every entity the mock providers can find: SPACE_ONE and its neighbours, the
 * lab stock that properties point to, and the special shapes of
 * `entityShapes/`. Pages, breadcrumbs and links all read from here.
 */
import type { ServerCapabilities } from "@/lib/model/ServerCapabilities";
import type {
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
  createdCollections,
  createdObjects,
  createdProjects,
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

/** The mock projects and those the user created since the server started. */
export function getMockProjects(): OpenbisProject[] {
  return [...allMockProjects, ...createdProjects];
}

/** The same for collections. */
export function getMockCollections(): OpenbisCollection[] {
  return [...allMockCollections, ...createdCollections];
}

const objects = [
  ...new Set([...allObjectsFlat, ...allObjectShapes, ...labStockObjects]),
];

/**
 * The mocks state only parents and containers. Children and components follow
 * from them, so both ends of a relation always agree.
 */
export const allMockObjects: OpenbisObject[] = objects.map((object) => ({
  ...object,
  children: objects
    .filter((o) => o.parents?.some((p) => p.permId === object.permId))
    .map(refTo),
  components: objects
    .filter((o) => o.container?.permId === object.permId)
    .map(refTo),
}));

/** The same for objects. */
export function getMockObjects(): OpenbisObject[] {
  return [...allMockObjects, ...createdObjects];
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

/**
 * Files stored directly on an object or collection, without folders; `null`
 * if the server has no such files.
 */
export function getMockFiles(ownerPermId: string): OpenbisFile[] | null {
  if (!mockServer.afs) return null;
  return afsFiles.filter((f) => f.ownerPermId === ownerPermId && !f.directory);
}
