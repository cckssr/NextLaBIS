/**
 * Every entity the mock providers can find: SPACE_ONE and its neighbours, the
 * lab stock that properties point to, and the special shapes of
 * `entityShapes/`. Pages, breadcrumbs and links all read from here.
 */
import type { SpaceOverview } from "@/lib/spaces/model";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
} from "../model/OpenBISModel";
import {
  allDatasetShapes,
  allObjectShapes,
  archiveOverview,
  collectionOldRuns,
} from "./entityShapes/entityShapeCases";
import { collectionOverviewMock } from "./mockCollection";
import { allObjectsFlat } from "./mockCollectionObjects";
import { datasetsMock } from "./mockDatasets";
import { labStockObjects, labStockOverview } from "./mockLabStock";
import { spaceOverviewMock } from "./mockSpace";

export const allMockSpaces: SpaceOverview[] = [
  ...spaceOverviewMock,
  labStockOverview,
  archiveOverview,
];

export const allMockProjects = allMockSpaces.flatMap(
  ({ projects }) => projects,
);

export const allMockCollections: OpenbisCollection[] = [
  ...collectionOverviewMock.collections,
  collectionOldRuns,
];

export const allMockObjects: OpenbisObject[] = [
  ...new Set([...allObjectsFlat, ...allObjectShapes, ...labStockObjects]),
];

export const allMockDatasets: OpenbisDataset[] = [
  ...datasetsMock,
  ...allDatasetShapes,
];
