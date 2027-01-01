import { runInSession } from "@/lib/auth/getSession";
import { fetchNavigationChildren } from "@/lib/openbis/fetchNavigationChildren";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getNavigationChildrenMock } from "./mockProvider";
import type { NavigationChildren, NavigationQuery } from "./model";

/**
 * Fetch one level of the side navigation: from openBIS, or mock data without a
 * server. The browser asks for it through `/api/navigation/children`.
 *
 * @param query Parent, sort order, filter, and length of the level
 */
export async function getNavigationChildren(
  query: NavigationQuery,
): Promise<NavigationChildren> {
  return getOpenbisServer()
    ? runInSession((session) => fetchNavigationChildren(session, query))
    : getNavigationChildrenMock(query);
}
