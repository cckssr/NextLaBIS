import type { CreatableKind, EntityPlace } from "@/lib/entities/newEntity";
import type { ExperimentDto, ProjectDto, SpaceDto } from "./dto";
import type { SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchCreatablePlaces } from "./fetchCanCreate";
import { ROW } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { collections, projects, spaces } from "./searchCriteria";
import { toCollectionRow, toProject, toSpace } from "./toModel";

async function fetchSpaces(session: OpenbisSession): Promise<EntityPlace[]> {
  const result = await callOpenbis<SearchResultDto<SpaceDto>>(
    session,
    "searchSpaces",
    [spaces(), dto("space.fetchoptions.SpaceFetchOptions")],
  );
  const reader = createDtoReader(result);
  const open = result.objects
    .map((ref) => toSpace(reader, reader.read(ref)))
    .filter((space) => !space.frozenForProjects);
  const creatable = await fetchCreatablePlaces(
    session,
    "PROJECT",
    open.map(({ code }) => `/${code}`),
  );
  return open
    .filter(({ code }) => creatable.has(`/${code}`))
    .map(({ kind, permId, code }) => ({
      kind,
      permId,
      code,
      identifier: null,
      name: null,
    }));
}

/** Projects that accept entities of the kind, and where the user can create them. */
async function fetchProjects(
  session: OpenbisSession,
  kind: "COLLECTION" | "OBJECT",
): Promise<EntityPlace[]> {
  const result = await callOpenbis<SearchResultDto<ProjectDto>>(
    session,
    "searchProjects",
    [projects(), dto("project.fetchoptions.ProjectFetchOptions")],
  );
  const reader = createDtoReader(result);
  const open = result.objects
    .map((ref) => toProject(reader, ref))
    .filter((project) =>
      kind === "OBJECT"
        ? !project.frozenForObjects
        : !project.frozenForCollections,
    );
  const creatable = await fetchCreatablePlaces(
    session,
    kind,
    open.map(({ identifier }) => identifier),
  );
  return open
    .filter(({ identifier }) => creatable.has(identifier))
    .map(({ kind, permId, code, identifier }) => ({
      kind,
      permId,
      code,
      identifier,
      name: null,
    }));
}

async function fetchCollections(session: OpenbisSession) {
  const result = await callOpenbis<SearchResultDto<ExperimentDto>>(
    session,
    "searchExperiments",
    [
      collections(),
      {
        ...ROW.COLLECTION,
        project: dto("project.fetchoptions.ProjectFetchOptions"),
      },
    ],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => toCollectionRow(reader, ref));
}

/**
 * Loads where the user can create an entity of a kind: spaces for a project,
 * projects for a collection, both projects and collections for an object. Left
 * out is what is frozen for it.
 */
export async function fetchPlaces(
  session: OpenbisSession,
  kind: CreatableKind,
): Promise<EntityPlace[]> {
  if (kind === "PROJECT") return fetchSpaces(session);
  if (kind === "COLLECTION") return fetchProjects(session, kind);

  const [openProjects, allCollections] = await Promise.all([
    fetchProjects(session, kind),
    fetchCollections(session),
  ]);
  // An object in a collection is in its project as well.
  const openIds = new Set(openProjects.map(({ permId }) => permId));
  return [
    ...openProjects,
    ...allCollections
      .filter(
        ({ project, frozenForObjects }) =>
          !frozenForObjects && project && openIds.has(project.permId),
      )
      .map(({ kind, permId, code, identifier, name }) => ({
        kind,
        permId,
        code,
        identifier,
        name,
      })),
  ];
}
