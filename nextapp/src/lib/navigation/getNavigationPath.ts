import { runInSession } from "@/lib/auth/getSession";
import { fetchNavigationPath } from "@/lib/openbis/fetchNavigationPath";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { getNavigationPathMock } from "./mockProvider";
import type { NavigationNode } from "./model";

/**
 * Fetch where an entity is in the side navigation: from openBIS, or mock data
 * without a server. The browser asks through `/api/navigation/path`, because
 * the navigation stays while the user moves from page to page.
 *
 * @returns From the space down to the entity; for a dataset down to its object
 *   or collection. Empty if the entity is unknown or not in the tree.
 */
export async function getNavigationPath({
  kind,
  id,
}: EntityPageId): Promise<NavigationNode[]> {
  return getOpenbisServer()
    ? runInSession((session) => fetchNavigationPath(session, kind, id))
    : getNavigationPathMock(kind, id);
}
