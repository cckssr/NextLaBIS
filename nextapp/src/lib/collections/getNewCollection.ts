import type { NewEntity } from "@/lib/entities/newEntity";
import { assertMockData } from "@/lib/mocks/assertMockData";
import {
  getNewCollectionMock,
  type NewCollectionQuery,
} from "./newCollectionProvider";

/**
 * Fetch what the form for a new collection needs.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @returns `null` if there is no such type
 */
export async function getNewCollection(
  query: NewCollectionQuery,
): Promise<NewEntity | null> {
  // Phase 1: Use mock data
  assertMockData();
  return getNewCollectionMock(query);
}
