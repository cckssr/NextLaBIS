import { runInSession } from "@/lib/auth/getSession";
import { fetchNavigationEntities } from "@/lib/openbis/fetchNavigationEntities";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { getNavigationEntitiesMock } from "./mockProvider";
import type { NavigationNode } from "./model";

/**
 * Fetch entities by their id, for the open tabs and the pages opened last:
 * from openBIS, or mock data without a server. The browser stores only ids, so
 * names are current and rights are checked again. It asks through
 * `/api/navigation/entities`.
 *
 * @returns In the same order, without entities that are unknown
 */
export async function getNavigationEntities(
  pages: EntityPageId[],
): Promise<NavigationNode[]> {
  return getOpenbisServer()
    ? runInSession((session) => fetchNavigationEntities(session, pages))
    : getNavigationEntitiesMock(pages);
}
