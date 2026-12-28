import { getNewEntityOf } from "@/lib/entities/getNewEntityOf";
import type { NewEntity } from "@/lib/entities/newEntity";
import { fetchNewCollection } from "@/lib/openbis/fetchNewEntity";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { NewCollectionQuery } from "./model";
import { getNewCollectionMock } from "./newCollectionProvider";

/**
 * Fetch what the form for a new collection needs.
 * Without an openBIS server it returns mock data.
 *
 * @returns `null` if there is no such type
 */
export async function getNewCollection(
  query: NewCollectionQuery,
): Promise<NewEntity | null> {
  if (!getOpenbisServer()) return getNewCollectionMock(query);
  return getNewEntityOf((session) => fetchNewCollection(session, query));
}
