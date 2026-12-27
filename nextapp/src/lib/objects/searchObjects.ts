"use server";

import { assertMockData } from "@/lib/mocks/assertMockData";
import { searchObjectsMock } from "./linkProvider";
import type { ObjectSearchQuery, RelatedObject } from "./model";

/**
 * Find objects to link as parents or children, by code, name, path, type, and
 * permId. Objects that are frozen for the relation are left out. A server
 * function, because the browser asks while the user types.
 * In Phase 2, this will search openBIS instead of mock data.
 */
export async function searchObjects(
  query: ObjectSearchQuery,
): Promise<RelatedObject[]> {
  // Phase 1: Use mock data
  assertMockData();
  return searchObjectsMock(query);
}
