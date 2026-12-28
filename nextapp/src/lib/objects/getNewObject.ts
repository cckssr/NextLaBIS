import type { NewEntity } from "@/lib/entities/newEntity";
import { assertMockData } from "@/lib/mocks/assertMockData";
import { getNewObjectMock, type NewObjectQuery } from "./newObjectProvider";

/**
 * Fetch what the form for a new object needs. With a source, the form starts
 * with its values (`copyableProperties`) and its place; with a parent, it is linked to it.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @returns `null` if there is no such type, source, or parent
 */
export async function getNewObject(
  query: NewObjectQuery,
): Promise<NewEntity | null> {
  // Phase 1: Use mock data
  assertMockData();
  return getNewObjectMock(query);
}
