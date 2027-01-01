import { runAsUser } from "@/lib/auth/getSession";
import type { EntityTypeChoice } from "@/lib/entities/newEntity";
import { fetchTypeChoice } from "@/lib/openbis/fetchTypeChoice";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getCollectionTypeChoiceMock } from "./newCollectionProvider";

/**
 * Fetch the types a new collection can have, and which of them the project
 * uses already.
 * Without an openBIS server it returns mock data.
 *
 * @param projectId A project (`toPlaceId`). One that is unknown or takes no
 *   collections counts as none.
 */
export async function getCollectionTypeChoice(
  projectId?: string,
): Promise<EntityTypeChoice> {
  if (!getOpenbisServer()) return getCollectionTypeChoiceMock(projectId);
  return runAsUser((session) =>
    fetchTypeChoice(session, "COLLECTION", projectId),
  );
}
