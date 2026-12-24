// Mock data provider for collections
// This will be replaced with real openBIS API calls in Phase 2

import { collectionOverviewMock } from "@/lib/mocks/mockCollection";
import { allMockObjects } from "@/lib/mocks/mockEntities";
import { CollectionOverview } from "./model";

/**
 * Get the collection page data by collection permId.
 * Phase 1: Looks the collection up in mockCollection.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param collectionPermId The permId of the collection
 * @returns The collection with its project and objects, or null if not found
 */
export function getCollectionOverviewMock(
  collectionPermId: string,
): CollectionOverview | null {
  const collection = collectionOverviewMock.collections.find(
    (c) => c.permId === collectionPermId,
  );
  if (!collection) return null;
  return {
    project: collectionOverviewMock.project,
    collection,
    objects: allMockObjects.filter(
      (o) => o.collection?.permId === collection.permId,
    ),
  };
}
