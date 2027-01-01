import { getNewEntityOf } from "@/lib/entities/getNewEntityOf";
import type { NewEntity } from "@/lib/entities/newEntity";
import { fetchNewDataset } from "@/lib/openbis/fetchNewEntity";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { NewDatasetQuery } from "./model";
import { getNewDatasetMock } from "./newDatasetProvider";

/**
 * Fetch what the form for a new dataset needs.
 * Without an openBIS server it returns mock data.
 *
 * @returns `null` if there is no such type, or the user cannot create datasets
 *   in the object or collection
 */
export async function getNewDataset(
  query: NewDatasetQuery,
): Promise<NewEntity | null> {
  if (!getOpenbisServer()) return getNewDatasetMock(query);
  return getNewEntityOf((session) => fetchNewDataset(session, query));
}
