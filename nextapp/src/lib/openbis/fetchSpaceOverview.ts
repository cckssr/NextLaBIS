import type { SpaceOverview } from "@/lib/spaces/model";
import type { SpaceDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PERSON } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  spaces,
  withCode,
  WITHOUT_COLLECTION,
  WITHOUT_PROJECT,
} from "./searchCriteria";
import { searchObjects } from "./searchObjects";
import { toProject, toSpace } from "./toModel";

const SPACE_OVERVIEW = dto("space.fetchoptions.SpaceFetchOptions", {
  registrator: PERSON,
  projects: dto("project.fetchoptions.ProjectFetchOptions"),
});

/** What openBIS knows of the page of a space; editing is up to the app. */
export type OpenbisSpaceOverview = Omit<
  SpaceOverview,
  "draftKey" | "canEdit" | "canCreate"
>;

/**
 * Loads what the page of a space shows.
 *
 * @returns `null` if the space does not exist or the user may not see it
 */
export async function fetchSpaceOverview(
  session: OpenbisSession,
  code: string,
): Promise<OpenbisSpaceOverview | null> {
  const [result, objects] = await Promise.all([
    callOpenbis<Record<string, SpaceDto>>(session, "getSpaces", [
      [dto("space.id.SpacePermId", { permId: code })],
      SPACE_OVERVIEW,
    ]),
    // A 20.10 server can be set up without objects in projects. The objects
    // of its collections then have no project either.
    searchObjects(
      session,
      spaces(withCode(code)),
      WITHOUT_PROJECT,
      WITHOUT_COLLECTION,
    ),
  ]);
  const [space] = Object.values(result);
  if (!space) return null;

  const reader = createDtoReader(result);
  return {
    space: toSpace(reader, space),
    projects: (space.projects ?? []).map((ref) => toProject(reader, ref)),
    objects,
  };
}
