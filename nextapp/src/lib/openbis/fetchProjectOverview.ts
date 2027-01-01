import { firstPageOf } from "@/lib/entities/entityList";
import type { ProjectOverview } from "@/lib/projects/model";
import type { ProjectDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchObjectList } from "./fetchEntityList";
import { PERSON, ROW } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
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
 * Loads what the page of a project shows.
 *
 * @returns `null` if the project does not exist or the user may not see it
 */
export async function fetchProjectOverview(
  session: OpenbisSession,
  permId: string,
): Promise<OpenbisProjectOverview | null> {
  const [result, objects] = await Promise.all([
    callOpenbis<Record<string, ProjectDto>>(session, "getProjects", [
      [dto("project.id.ProjectPermId", { permId })],
      PROJECT_OVERVIEW,
    ]),
    fetchObjectList(
      session,
      firstPageOf({ kind: "OBJECT", place: { kind: "PROJECT", id: permId } }),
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
    objects,
  };
}
