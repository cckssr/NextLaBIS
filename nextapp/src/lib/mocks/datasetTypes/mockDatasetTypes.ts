/** Dataset types of the mocks. The remaining types have no properties. */
import { analyzedDataType } from "./analyzedData";
import type { MockDatasetType } from "./MockDatasetType";
import { rawDataType } from "./rawData";

export const mockDatasetTypes: readonly MockDatasetType[] = [
  rawDataType,
  analyzedDataType,
];
