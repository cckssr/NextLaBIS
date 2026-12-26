"use server";

import { assertMockData } from "@/lib/mocks/assertMockData";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { getNavigationPathMock } from "./mockProvider";
import type { NavigationNode } from "./model";

/**
 * Fetch where an entity is in the side navigation. A server function, because
 * the navigation stays while the user moves from page to page.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @param kind Entity kind of the current page
 * @param id Space code for a space, permId for every other kind
 * @returns From the space down to the entity; for a dataset down to its object
 *   or collection. Empty if the entity is unknown or not in the tree.
 */
export async function getNavigationPath(
  kind: OpenbisEntityKind,
  id: string,
): Promise<NavigationNode[]> {
  // Phase 1: Use mock data
  assertMockData();
  return getNavigationPathMock(kind, id);
}
