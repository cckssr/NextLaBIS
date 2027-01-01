import { getInternalProperty } from "@/lib/entities/internalProperty";
import type {
  EntityPlace,
  EntityTypeChoice,
  TypedCreatableKind,
} from "@/lib/entities/newEntity";
import { toPlaceId } from "@/lib/utils/entityHref";
import type { EntityTypeDto, ExperimentDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { NAMED_TYPE, ROW } from "./fetchOptions";
import { fetchParent } from "./fetchParent";
import { fetchPlaces } from "./fetchPlaces";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  objects,
  projects,
  withCollectionType,
  withObjectType,
  withPermId,
} from "./searchCriteria";
import { toAssignments, toProperties } from "./toModel";

const TYPE_SEARCHES = {
  COLLECTION: [
    "searchExperimentTypes",
    "experiment.search.ExperimentTypeSearchCriteria",
  ],
  OBJECT: ["searchSampleTypes", "sample.search.SampleTypeSearchCriteria"],
} as const;

async function fetchTypes(session: OpenbisSession, kind: TypedCreatableKind) {
  const [method, criteria] = TYPE_SEARCHES[kind];
  const result = await callOpenbis<SearchResultDto<EntityTypeDto>>(
    session,
    method,
    [dto(criteria), NAMED_TYPE[kind]],
  );
  const reader = createDtoReader(result);
  return result.objects.map((ref) => {
    const { code, description } = reader.read(ref);
    return {
      code,
      description: description || undefined,
      properties: toAssignments(reader, ref).map(({ propertyType }) => ({
        code: propertyType.code,
        label: propertyType.label,
      })),
    };
  });
}

/** How many entities of each type a place has, without loading them. */
async function countTypes(
  session: OpenbisSession,
  kind: TypedCreatableKind,
  place: EntityPlace,
  codes: readonly string[],
): Promise<number[]> {
  if (codes.length === 0) return [];
  const inPlace = (place.kind === "COLLECTION" ? collections : projects)(
    withPermId(place.permId),
  );
  const { results } = await callOpenbis<{
    results: { searchResult: { totalCount: number } }[];
  }>(session, "executeOperations", [
    codes.map((code) =>
      kind === "OBJECT"
        ? dto("sample.search.SearchSamplesOperation", {
            criteria: objects(inPlace, withObjectType(code)),
            fetchOptions: dto("sample.fetchoptions.SampleFetchOptions", {
              count: 0,
            }),
          })
        : dto("experiment.search.SearchExperimentsOperation", {
            criteria: collections(inPlace, withCollectionType(code)),
            fetchOptions: dto(
              "experiment.fetchoptions.ExperimentFetchOptions",
              { count: 0 },
            ),
          }),
    ),
    dto("operation.SynchronousOperationExecutionOptions"),
  ]);
  return results.map(({ searchResult }) => searchResult.totalCount);
}

/** The type of objects a collection is meant for, a setting of the ELN. */
async function fetchDefaultType(session: OpenbisSession, place: EntityPlace) {
  if (place.kind !== "COLLECTION") return undefined;
  const result = await callOpenbis<Record<string, ExperimentDto>>(
    session,
    ENTITY_REQUESTS.COLLECTION.get,
    [[toPermId("COLLECTION", place.permId)], ROW.COLLECTION],
  );
  const [collection] = Object.values(result);
  if (!collection) return undefined;
  const reader = createDtoReader(result);
  return getInternalProperty(
    "DEFAULT_OBJECT_TYPE",
    toAssignments(reader, collection.type),
    toProperties(reader, collection),
  );
}

/**
 * Loads the types a new object or collection can have, and which of them the
 * place uses already.
 *
 * @param placeId See `toPlaceId`. A place where the user cannot create the
 *   entity counts as none.
 * @param parentId permId of the object the new one is made from; the same
 *   applies if it takes no children
 */
export async function fetchTypeChoice(
  session: OpenbisSession,
  kind: TypedCreatableKind,
  placeId?: string,
  parentId?: string,
): Promise<EntityTypeChoice> {
  const [types, places, parent] = await Promise.all([
    fetchTypes(session, kind),
    placeId ? fetchPlaces(session, kind) : [],
    parentId ? fetchParent(session, parentId) : null,
  ]);
  const place = places.find((p) => toPlaceId(p) === placeId) ?? null;
  const [counts, defaultType] = place
    ? await Promise.all([
        countTypes(
          session,
          kind,
          place,
          types.map(({ code }) => code),
        ),
        fetchDefaultType(session, place),
      ])
    : [[], undefined];
  return {
    kind,
    place,
    parent,
    types: types.map((type, index) => ({
      ...type,
      usedInPlace: counts[index] ?? 0,
      isDefault: type.code === defaultType,
    })),
  };
}
