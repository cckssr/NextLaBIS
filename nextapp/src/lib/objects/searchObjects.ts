import { runInSession } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { searchLinkableObjects } from "@/lib/openbis/searchLinkableObjects";
import { searchObjectsMock } from "./linkProvider";
import type { ObjectSearchQuery, RelatedObject } from "./model";

/**
 * Find objects to link as parents or children, or for an `OBJECT` property, by
 * code, name, path, type, and permId. Objects that are frozen for the relation
 * are left out.
 * Without an openBIS server it searches the mock data.
 */
export async function searchObjects(
  query: ObjectSearchQuery,
): Promise<RelatedObject[]> {
  if (!getOpenbisServer()) return searchObjectsMock(query);
  return runInSession((session) => searchLinkableObjects(session, query));
}
