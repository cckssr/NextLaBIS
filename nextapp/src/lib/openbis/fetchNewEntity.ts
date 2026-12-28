import type { NewCollectionQuery } from "@/lib/collections/model";
import { copyableProperties } from "@/lib/entities/copyableProperties";
import { getEntityName } from "@/lib/entities/getEntityName";
import type { NewEntity } from "@/lib/entities/newEntity";
import type { NewObjectQuery } from "@/lib/objects/model";
import { toPlaceId } from "@/lib/utils/entityHref";
import { fetchEntityType } from "./fetchEntityType";
import { fetchObjectOverview } from "./fetchObjectOverview";
import { fetchParent } from "./fetchParent";
import { fetchPlaces } from "./fetchPlaces";
import type { OpenbisSession } from "./rpc";

/** What openBIS knows of a new entity; the draft is up to the app. */
export type OpenbisNewEntity = Omit<NewEntity, "draftKey">;

/**
 * Loads what the form for a new object needs. With a source, it starts with
 * its values, its place, and its parents; with a parent, it is linked to it.
 *
 * @returns `null` if there is no such type, source, or parent
 */
export async function fetchNewObject(
  session: OpenbisSession,
  { typeCode, placeId, sourceId, parentId }: NewObjectQuery,
): Promise<OpenbisNewEntity | null> {
  const [source, parent] = await Promise.all([
    sourceId ? fetchObjectOverview(session, sourceId) : null,
    parentId ? fetchParent(session, parentId) : null,
  ]);
  // Without them, the form would silently be empty.
  if ((sourceId && !source) || (parentId && !parent)) return null;
  const [type, places] = await Promise.all([
    fetchEntityType(
      session,
      "OBJECT",
      source?.object.type.code ?? typeCode ?? "",
    ),
    fetchPlaces(session, "OBJECT"),
  ]);
  if (!type) return null;

  const { assignments } = type;
  const sourcePlace = source?.object.collection ?? source?.object.project;
  const chosenId =
    placeId ?? (sourcePlace ? toPlaceId(sourcePlace) : undefined);
  return {
    kind: "OBJECT",
    ...type,
    properties: source
      ? copyableProperties(assignments, source.object.properties)
      : {},
    referenceObjects: source?.referenceObjects ?? [],
    places,
    place: places.find((place) => toPlaceId(place) === chosenId) ?? null,
    source: source
      ? {
          permId: source.object.permId,
          code: source.object.code,
          name: getEntityName(assignments, source.object.properties),
        }
      : null,
    parent,
    // openBIS would not link the duplicate to the others.
    parents: source
      ? source.parents.filter((object) => !object.frozenForChildren)
      : parent
        ? [parent]
        : [],
  };
}

/**
 * Loads what the form for a new collection needs.
 *
 * @returns `null` if there is no such type
 */
export async function fetchNewCollection(
  session: OpenbisSession,
  { typeCode, projectId }: NewCollectionQuery,
): Promise<OpenbisNewEntity | null> {
  const [type, places] = await Promise.all([
    fetchEntityType(session, "COLLECTION", typeCode ?? ""),
    fetchPlaces(session, "COLLECTION"),
  ]);
  if (!type) return null;
  return {
    kind: "COLLECTION",
    ...type,
    properties: {},
    referenceObjects: [],
    places,
    place: places.find((place) => toPlaceId(place) === projectId) ?? null,
    source: null,
  };
}
