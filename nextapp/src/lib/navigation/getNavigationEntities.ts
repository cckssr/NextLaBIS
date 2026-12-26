"use server";

import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { getNavigationEntitiesMock } from "./mockProvider";
import type { NavigationNode } from "./model";

/**
 * Fetch entities by their id, for the pages opened last. The browser stores
 * only ids, so names are current and rights are checked again.
 * In Phase 2, this will call the openBIS API instead of mock data.
 *
 * @returns In the same order, without entities that are unknown
 */
export async function getNavigationEntities(
  pages: EntityPageId[],
): Promise<NavigationNode[]> {
  // The open tabs work without names, so this is no error.
  if (getOpenbisServer()) return [];
  // Phase 1: Use mock data
  return getNavigationEntitiesMock(pages);
}
