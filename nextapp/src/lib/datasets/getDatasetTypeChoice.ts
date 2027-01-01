import { runAsUser } from "@/lib/auth/getSession";
import type { EntityTypeChoice } from "@/lib/entities/newEntity";
import { fetchTypeChoice } from "@/lib/openbis/fetchTypeChoice";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getDatasetTypeChoiceMock } from "./newDatasetProvider";

/**
 * Fetch the types a new dataset can have, and which of them the object or
 * collection uses already.
 * Without an openBIS server it returns mock data.
 *
 * @param placeId The object or collection (`toPlaceId`)
 * @returns `null` if the user cannot create datasets there
 */
export async function getDatasetTypeChoice(
  placeId: string,
): Promise<EntityTypeChoice | null> {
  if (!getOpenbisServer()) return getDatasetTypeChoiceMock(placeId);
  const choice = await runAsUser((session) =>
    fetchTypeChoice(session, "DATASET", placeId),
  );
  return choice.place ? choice : null;
}
