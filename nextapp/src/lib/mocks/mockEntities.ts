/**
 * Every object and dataset the mock providers can find: the ones in the
 * collections of QD_CHAR_2024 and the special shapes of `entityShapes/`.
 */
import type { OpenbisDataset, OpenbisObject } from "../model/OpenBISModel";
import {
  allDatasetShapes,
  allObjectShapes,
} from "./entityShapes/entityShapeCases";
import { allObjectsFlat } from "./mockCollectionObjects";
import { datasetsMock } from "./mockDatasets";

export const allMockObjects: OpenbisObject[] = [
  ...new Set([...allObjectsFlat, ...allObjectShapes]),
];

export const allMockDatasets: OpenbisDataset[] = [
  ...datasetsMock,
  ...allDatasetShapes,
];
