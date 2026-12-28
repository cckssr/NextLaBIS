import { runAsUser } from "@/lib/auth/getSession";
import type { EntityTypeChoice } from "@/lib/entities/newEntity";
import { fetchTypeChoice } from "@/lib/openbis/fetchTypeChoice";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getObjectTypeChoiceMock } from "./newObjectProvider";

/**
 * Fetch the object types a new object can have, and which of them the place
 * uses already.
 * Without an openBIS server it returns mock data.
 *
 * @param placeId A project or collection (`toPlaceId`). One that is unknown or
 *   takes no objects counts as none.
 * @param parentId permId of the object the new one is made from; the same
 *   applies if it takes no children
 */
export async function getObjectTypeChoice(
  placeId?: string,
  parentId?: string,
): Promise<EntityTypeChoice> {
  if (!getOpenbisServer()) return getObjectTypeChoiceMock(placeId, parentId);
  return runAsUser((session) =>
    fetchTypeChoice(session, "OBJECT", placeId, parentId),
  );
}
