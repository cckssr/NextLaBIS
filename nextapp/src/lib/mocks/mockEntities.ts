/**
 * Every entity the mock providers can find: SPACE_ONE and its neighbours, the
 * lab stock that properties point to, and the special shapes of
 * `entityShapes/`. Pages, breadcrumbs and links all read from here.
 */
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
} from "../model/OpenBISModel";
import {
  allDatasetShapes,
  allObjectShapes,
  archiveContent,
  collectionOldRuns,
} from "./entityShapes/entityShapeCases";
import { qdCharCollections } from "./mockCollection";
import { allObjectsFlat } from "./mockCollectionObjects";
import { datasetsMock } from "./mockDatasets";
import { labStockObjects, labStockContent } from "./mockLabStock";
import { mockSpaceContents, type MockSpaceContent } from "./mockSpace";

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

export const allMockObjects: OpenbisObject[] = [
  ...new Set([...allObjectsFlat, ...allObjectShapes, ...labStockObjects]),
];

export const allMockDatasets: OpenbisDataset[] = [
  ...datasetsMock,
  ...allDatasetShapes,
];
