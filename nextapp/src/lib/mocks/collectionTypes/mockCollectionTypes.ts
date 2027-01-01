/**
 * Collection types of the mocks. The remaining types of the mock collections
 * have no properties, as `UNKNOWN` on a new openBIS server.
 */
import { characterizationDataType } from "./characterizationData";
import { defaultCollectionType } from "./defaultCollection";
import type { MockCollectionType } from "./MockCollectionType";
import { syntheticSampleBatchType } from "./syntheticSampleBatch";

export const mockCollectionTypes: readonly MockCollectionType[] = [
  defaultCollectionType,
  syntheticSampleBatchType,
  characterizationDataType,
];
