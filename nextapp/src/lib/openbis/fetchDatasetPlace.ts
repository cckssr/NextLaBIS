import type { EntityPlace } from "@/lib/entities/newEntity";
import { parseEntityHref } from "@/lib/utils/entityHref";
import type { ExperimentDto, SampleDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { fetchCanCreate } from "./fetchCanCreate";
import { ROW } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toCollectionRow, toObjectRow } from "./toModel";

const PROJECT = dto("project.fetchoptions.ProjectFetchOptions");

/**
 * Loads the object or collection of a new dataset.
 *
 * @param placeId See `toPlaceId`
 * @returns `null` if it does not exist, is frozen for datasets, or the user
 *   has no right to create one there
 */
export async function fetchDatasetPlace(
  session: OpenbisSession,
  placeId: string,
): Promise<EntityPlace | null> {
  const id = parseEntityHref(placeId);
  const found =
    id?.kind === "OBJECT"
      ? await fetchObject(session, id.id)
      : id?.kind === "COLLECTION"
        ? await fetchCollection(session, id.id)
        : null;
  if (!found?.path || found.frozen) return null;
  return (await fetchCanCreate(session, "DATASET", found.path))
    ? found.place
    : null;
}

/** An object or collection, and what decides about its datasets. */
interface DatasetPlace {
  place: EntityPlace;
  /** Identifier of the project or space that has the rights. */
  path?: string;
  frozen: boolean;
}

async function fetchObject(
  session: OpenbisSession,
  permId: string,
): Promise<DatasetPlace | null> {
  const result = await callOpenbis<Record<string, SampleDto>>(
    session,
    ENTITY_REQUESTS.OBJECT.get,
    [
      [toPermId("OBJECT", permId)],
      {
        ...ROW.OBJECT,
        space: dto("space.fetchoptions.SpaceFetchOptions"),
        project: PROJECT,
      },
    ],
  );
  const [object] = Object.values(result);
  if (!object) return null;
  const reader = createDtoReader(result);
  const row = toObjectRow(reader, object);
  const collection =
    object.experiment === null ? null : reader.read(object.experiment);
  const { kind, permId: id, code, identifier, name, space, project } = row;
  return {
    place: { kind, permId: id, code, identifier, name },
    path: project?.identifier ?? (space ? `/${space.code}` : undefined),
    frozen: row.frozenForDatasets || (collection?.frozenForDataSets ?? false),
  };
}

async function fetchCollection(
  session: OpenbisSession,
  permId: string,
): Promise<DatasetPlace | null> {
  const result = await callOpenbis<Record<string, ExperimentDto>>(
    session,
    ENTITY_REQUESTS.COLLECTION.get,
    [[toPermId("COLLECTION", permId)], { ...ROW.COLLECTION, project: PROJECT }],
  );
  const [collection] = Object.values(result);
  if (!collection) return null;
  const row = toCollectionRow(createDtoReader(result), collection);
  const { kind, permId: id, code, identifier, name, project } = row;
  return {
    place: { kind, permId: id, code, identifier, name },
    path: project?.identifier,
    frozen: row.frozenForDatasets,
  };
}
