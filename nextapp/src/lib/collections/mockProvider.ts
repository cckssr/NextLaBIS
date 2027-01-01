// Mock data provider for collections
// This will be replaced with real openBIS API calls in Phase 2

import { firstPageOf } from "@/lib/entities/entityList";
import { acceptsDatasets } from "@/lib/datasets/newDatasetProvider";
import {
  getDatasetListMock,
  getObjectListMock,
} from "@/lib/entities/entityListMock";
import { getMockCollections } from "@/lib/mocks/mockEntities";
import { getMockProperties } from "@/lib/mocks/mockEntityProperties";
import type { CollectionOverview } from "./model";

/**
 * Get the collection page data by collection permId.
 * Phase 1: Looks the collection up in mockEntities.ts
 * Phase 2: Will fetch from openBIS API
 *
 * @param collectionPermId The permId of the collection
 * @returns The collection with its properties, objects, and datasets, or
 *   null if not found
 */
export function getCollectionOverviewMock(
  collectionPermId: string,
): CollectionOverview | null {
  const collection = getMockCollections().find(
    (c) => c.permId === collectionPermId,
  );
  if (!collection) return null;
  const place = { kind: "COLLECTION", id: collectionPermId } as const;
  const { properties, ...overview } = getMockProperties(collection);
  return {
    ...overview,
    collection: { ...collection, properties },
    canEdit: true,
    canCreate: true,
    canCreateDataset: acceptsDatasets(collection),
    canUploadFiles: !collection.frozenForFiles,
    objects: getObjectListMock(firstPageOf({ kind: "OBJECT", place })),
    datasets: getDatasetListMock(firstPageOf({ kind: "DATASET", place })),
  };
}
