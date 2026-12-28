import { runAsUser } from "@/lib/auth/getSession";
import { fetchPlaces } from "@/lib/openbis/fetchPlaces";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { toPlaceId } from "@/lib/utils/entityHref";
import type { NewProject } from "./model";
import { getNewProjectMock } from "./newProjectProvider";

/**
 * Fetch what the form for a new project needs.
 * Without an openBIS server it returns mock data.
 *
 * @param spaceId A space (`toPlaceId`). One that is unknown or takes no
 *   projects counts as none.
 */
export async function getNewProject(spaceId?: string): Promise<NewProject> {
  if (!getOpenbisServer()) return getNewProjectMock(spaceId);
  const spaces = await runAsUser((session) => fetchPlaces(session, "PROJECT"));
  return {
    spaces,
    space: spaces.find((space) => toPlaceId(space) === spaceId) ?? null,
  };
}
