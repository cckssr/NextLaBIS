import type { MovableKind, PlaceRef } from "@/lib/entities/movePlace";
import type { ExperimentDto, ProjectDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { sendUpdate, toPermId } from "./entityRequests";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toRef } from "./toModel";

const PROJECT = dto("project.fetchoptions.ProjectFetchOptions", {
  space: dto("space.fetchoptions.SpaceFetchOptions"),
});
const COLLECTION = dto("experiment.fetchoptions.ExperimentFetchOptions", {
  project: PROJECT,
});

const toField = (value: unknown) =>
  dto("common.update.FieldUpdateValue", { isModified: true, value });

/** An object states all levels above it, and openBIS wants them to agree. */
async function fetchObjectFields(session: OpenbisSession, place: PlaceRef) {
  const isCollection = place.kind === "COLLECTION";
  const result = await callOpenbis<Record<string, ExperimentDto | ProjectDto>>(
    session,
    isCollection ? "getExperiments" : "getProjects",
    [[toPermId(place.kind, place.permId)], isCollection ? COLLECTION : PROJECT],
  );
  const [found] = Object.values(result);
  if (!found) throw new OpenbisError("notFound", "The new place was not found");
  const reader = createDtoReader(result);
  const project = isCollection
    ? reader.read((found as ExperimentDto).project!)
    : (found as ProjectDto);
  return {
    experimentId: toField(
      isCollection ? toPermId("COLLECTION", place.permId) : null,
    ),
    projectId: toField(
      toPermId("PROJECT", toRef(reader, "PROJECT", project).permId),
    ),
    spaceId: toField(
      toPermId("SPACE", toRef(reader, "SPACE", project.space!).permId),
    ),
  };
}

/**
 * Moves an entity to another place. Its permId stays. What is in a project or
 * collection goes along, and so do the datasets of an object, but not its
 * children and components.
 */
export async function sendMove(
  session: OpenbisSession,
  kind: MovableKind,
  permId: string,
  place: PlaceRef,
): Promise<void> {
  const id = toField(toPermId(place.kind, place.permId));
  await sendUpdate(
    session,
    kind,
    permId,
    kind === "PROJECT"
      ? { spaceId: id }
      : kind === "COLLECTION"
        ? { projectId: id }
        : await fetchObjectFields(session, place),
  );
}
