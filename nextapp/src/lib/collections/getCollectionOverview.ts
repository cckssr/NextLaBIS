import { getCollectionOverviewMock } from "./mockProvider";
import { CollectionOverview } from "./model";
import { OpenbisPermId } from "../model/OpenBISModel";

/**
 * Fetch the collection page data: the collection, its project and its objects.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param collectionPermId The permId of the collection to fetch
 * @returns Collection overview data, or `null` if the collection does not exist
 */
export async function getCollectionOverview(
  collectionPermId: OpenbisPermId,
): Promise<CollectionOverview | null> {
  // Phase 1: Use mock data
  return getCollectionOverviewMock(collectionPermId);
}
