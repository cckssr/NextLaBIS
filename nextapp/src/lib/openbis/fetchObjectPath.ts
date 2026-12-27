import type { WithName } from "@/lib/entities/model";
import type { EntityRef } from "@/lib/model/OpenBISModel";
import type { SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { NAMED_TYPE, PROPERTIES } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toName, toRef } from "./toModel";

const PROJECT = dto("project.fetchoptions.ProjectFetchOptions");

const OBJECT_PATH = dto("sample.fetchoptions.SampleFetchOptions", {
  type: NAMED_TYPE.OBJECT,
  properties: PROPERTIES,
  space: dto("space.fetchoptions.SpaceFetchOptions"),
  project: PROJECT,
  experiment: dto("experiment.fetchoptions.ExperimentFetchOptions", {
    type: NAMED_TYPE.COLLECTION,
    properties: PROPERTIES,
    project: PROJECT,
  }),
});

/**
 * Loads the entities above an object and the object itself, from the top.
 * Levels it does not have are missing.
 *
 * @returns An empty list if the object does not exist or the user may not see
 *   it
 */
export async function fetchObjectPath(
  session: OpenbisSession,
  permId: string,
): Promise<WithName<EntityRef>[]> {
  const result = await callOpenbis<Record<string, SampleDto>>(
    session,
    "getSamples",
    [[dto("sample.id.SamplePermId", { permId })], OBJECT_PATH],
  );
  const [object] = Object.values(result);
  if (!object) return [];

  const reader = createDtoReader(result);
  const collection =
    object.experiment === null ? null : reader.read(object.experiment);
  // An object can lack the project that its collection has.
  const project = object.project ?? collection?.project ?? null;

  const path: WithName<EntityRef>[] = [];
  // Spaces and projects have no name.
  if (object.space !== null)
    path.push({ ...toRef(reader, "SPACE", object.space), name: null });
  if (project !== null)
    path.push({ ...toRef(reader, "PROJECT", project), name: null });
  if (collection !== null)
    path.push({
      ...toRef(reader, "COLLECTION", collection),
      name: toName(reader, collection),
    });
  path.push({
    ...toRef(reader, "OBJECT", object),
    name: toName(reader, object),
  });
  return path;
}
