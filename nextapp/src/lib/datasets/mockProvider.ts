// Mock data provider for datasets
// This will be replaced with real openBIS API calls in Phase 2

import { datasetFiles } from "@/lib/mocks/mockDatasets";
import { getMockDatasets } from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type { EntityRef } from "@/lib/model/OpenBISModel";
import type { DatasetOverview } from "./model";

/** The datasets behind references, in the order of the references. */
const loadRefs = (refs: readonly EntityRef<"DATASET">[] = []) =>
  refs.flatMap(({ permId }) =>
    getMockDatasets()
      .filter((d) => d.permId === permId)
      .map(withMockName),
  );

/**
 * Get a dataset with its property values, relations and files.
 * Phase 1: Looks the dataset up in mockEntities.ts
 * Phase 2: Will fetch from openBIS API, the files from the data store server
 *
 * @param permId The permId of the dataset
 * @returns The dataset overview or null if not found
 */
export function getDatasetOverviewMock(permId: string): DatasetOverview | null {
  const dataset = getMockDatasets().find((d) => d.permId === permId);
  if (!dataset) return null;
  const { properties, ...overview } = getMockProperties(dataset);
  return {
    ...overview,
    dataset: { ...dataset, properties },
    canEdit: true,
    parents: loadRefs(dataset.parents),
    children: loadRefs(dataset.children),
    containers: loadRefs(dataset.containers),
    components: loadRefs(dataset.components),
    files:
      dataset.datasetKind === "PHYSICAL"
        ? datasetFiles.filter((f) => f.ownerPermId === permId && !f.directory)
        : null,
  };
}
