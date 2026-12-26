"use server";

import { assertMockData } from "@/lib/mocks/assertMockData";
import { getNavigationChildrenMock } from "./mockProvider";
import type { NavigationChildren, NavigationQuery } from "./model";

/**
 * Fetch one level of the side navigation. A server function, because the
 * browser asks for a level when it is opened.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param query Parent, sort order, filter, and length of the level
 */
export async function getNavigationChildren(
  query: NavigationQuery,
): Promise<NavigationChildren> {
  // Phase 1: Use mock data
  assertMockData();
  return getNavigationChildrenMock(query);
}
