// Mock data provider for datasets
// This will be replaced with real openBIS API calls in Phase 2

import { allMockDatasets } from "@/lib/mocks/mockEntities";
import type { DatasetOverview } from "./model";

/**
 * Get the dataset page data by dataset permId.
 * Phase 1: Looks the dataset up in mockEntities.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param permId The permId of the dataset
 * @returns The dataset overview or null if not found
 */
export function getDatasetOverviewMock(permId: string): DatasetOverview | null {
  const dataset = allMockDatasets.find((d) => d.permId === permId);
  return dataset ? { dataset } : null;
}
