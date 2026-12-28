// Mock data provider for collections
// This will be replaced with real openBIS API calls in Phase 2

import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockFiles,
} from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type { CollectionOverview } from "./model";

/**
 * Get the collection page data by collection permId.
 * Phase 1: Looks the collection up in mockEntities.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param collectionPermId The permId of the collection
 * @returns The collection with its properties, objects, datasets, and files,
 *   or null if not found
 */
export function getCollectionOverviewMock(
  collectionPermId: string,
): CollectionOverview | null {
  const collection = getMockCollections().find(
    (c) => c.permId === collectionPermId,
  );
  if (!collection) return null;
  const { properties, ...overview } = getMockProperties(collection);
  return {
    ...overview,
    collection: { ...collection, properties },
    canEdit: true,
    canCreate: true,
    objects: getMockObjects()
      .filter((o) => o.collection?.permId === collection.permId)
      .map(withMockName),
    // openBIS sets the collection of an object's dataset too.
    datasets: getMockDatasets()
      .filter((d) => d.collection?.permId === collection.permId)
      .map(withMockName),
    files: getMockFiles(collection.permId),
  };
}
