import { getNewEntityOf } from "@/lib/entities/getNewEntityOf";
import type { NewEntity } from "@/lib/entities/newEntity";
import { fetchNewObject } from "@/lib/openbis/fetchNewEntity";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { NewObjectQuery } from "./model";
import { getNewObjectMock } from "./newObjectProvider";

/**
 * Fetch what the form for a new object needs. With a source, the form starts
 * with its values (`copyableProperties`) and its place; with a parent, it is
 * linked to it.
 * Without an openBIS server it returns mock data.
 *
 * @returns `null` if there is no such type, source, or parent
 */
export async function getNewObject(
  query: NewObjectQuery,
): Promise<NewEntity | null> {
  if (!getOpenbisServer()) return getNewObjectMock(query);
  return getNewEntityOf((session) => fetchNewObject(session, query));
}
