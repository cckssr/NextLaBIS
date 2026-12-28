import type { ProjectOverview } from "@/lib/projects/model";
import type { ProjectDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { PERSON, ROW } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  projects,
  withPermId,
  withProperty,
  WITHOUT_COLLECTION,
} from "./searchCriteria";
import { searchObjects } from "./searchObjects";
import { toCollectionRow, toProject } from "./toModel";

const PROJECT_OVERVIEW = dto("project.fetchoptions.ProjectFetchOptions", {
  space: dto("space.fetchoptions.SpaceFetchOptions"),
  leader: PERSON,
  registrator: PERSON,
  modifier: PERSON,
  experiments: ROW.COLLECTION,
});

/** What openBIS knows of the page of a project; editing is up to the app. */
export type OpenbisProjectOverview = Omit<
  ProjectOverview,
  "draftKey" | "canEdit" | "canCreate"
>;

/**
 * Loads what the page of a project shows. Its objects are chosen as in
 * `isInProjectOverview`, but by openBIS, so that the others are not sent.
 *
 * @returns `null` if the project does not exist or the user may not see it
 */
export async function fetchProjectOverview(
  session: OpenbisSession,
  permId: string,
): Promise<OpenbisProjectOverview | null> {
  const inProject = projects(withPermId(permId));
  const [result, withoutCollection, marked] = await Promise.all([
    callOpenbis<Record<string, ProjectDto>>(session, "getProjects", [
      [dto("project.id.ProjectPermId", { permId })],
      PROJECT_OVERVIEW,
    ]),
    searchObjects(session, inProject, WITHOUT_COLLECTION),
    searchObjects(
      session,
      // Not by the project of the object, which 20.10 can leave out.
      collections(inProject),
      // In a search, openBIS 7 accepts internal codes with `$` too.
      withProperty("$SHOW_IN_PROJECT_OVERVIEW", "true"),
    ),
  ]);
  const [project] = Object.values(result);
  if (!project) return null;

  const reader = createDtoReader(result);
  return {
    project: toProject(reader, project),
    collections: (project.experiments ?? []).map((ref) =>
      toCollectionRow(reader, ref),
    ),
    objects: [...withoutCollection, ...marked],
  };
}
