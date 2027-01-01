import { getInternalProperty } from "@/lib/entities/internalProperty";
import type {
  EntityPlace,
  EntityTypeChoice,
  TypedEntityKind,
} from "@/lib/entities/newEntity";
import { toPlaceId } from "@/lib/utils/entityHref";
import type { EntityTypeDto, ExperimentDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { NAMED_TYPE, ROW } from "./fetchOptions";
import { fetchDatasetPlace } from "./fetchDatasetPlace";
import { fetchParent } from "./fetchParent";
import { fetchPlaces } from "./fetchPlaces";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  datasets,
  objects,
  projects,
  spaces,
  withCollectionType,
  withDatasetType,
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
  DATASET: ["searchDataSetTypes", "dataset.search.DataSetTypeSearchCriteria"],
} as const;

async function fetchTypes(session: OpenbisSession, kind: TypedEntityKind) {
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

const PLACE_CRITERIA = {
  SPACE: spaces,
  PROJECT: projects,
  COLLECTION: collections,
  OBJECT: objects,
};

const COUNT_ONLY = { count: 0 };

const TYPE_COUNTS: Record<
  TypedEntityKind,
  (inPlace: unknown, code: string) => unknown
> = {
  OBJECT: (inPlace, code) =>
    dto("sample.search.SearchSamplesOperation", {
      criteria: objects(inPlace, withObjectType(code)),
      fetchOptions: dto("sample.fetchoptions.SampleFetchOptions", COUNT_ONLY),
    }),
  COLLECTION: (inPlace, code) =>
    dto("experiment.search.SearchExperimentsOperation", {
      criteria: collections(inPlace, withCollectionType(code)),
      fetchOptions: dto(
        "experiment.fetchoptions.ExperimentFetchOptions",
        COUNT_ONLY,
      ),
    }),
  DATASET: (inPlace, code) =>
    dto("dataset.search.SearchDataSetsOperation", {
      criteria: datasets(inPlace, withDatasetType(code)),
      fetchOptions: dto("dataset.fetchoptions.DataSetFetchOptions", COUNT_ONLY),
    }),
};

/** How many entities of each type a place has, without loading them. */
async function countTypes(
  session: OpenbisSession,
  kind: TypedEntityKind,
  place: EntityPlace,
  codes: readonly string[],
): Promise<number[]> {
  if (codes.length === 0) return [];
  const inPlace = PLACE_CRITERIA[place.kind](withPermId(place.permId));
  const { results } = await callOpenbis<{
    results: { searchResult: { totalCount: number } }[];
  }>(session, "executeOperations", [
    codes.map((code) => TYPE_COUNTS[kind](inPlace, code)),
    dto("operation.SynchronousOperationExecutionOptions"),
  ]);
  return results.map(({ searchResult }) => searchResult.totalCount);
}

async function fetchPlace(
  session: OpenbisSession,
  kind: TypedEntityKind,
  placeId: string,
): Promise<EntityPlace | null> {
  if (kind === "DATASET") return fetchDatasetPlace(session, placeId);
  const places = await fetchPlaces(session, kind);
  return places.find((place) => toPlaceId(place) === placeId) ?? null;
}

/** The type of objects a collection is meant for, a setting of the ELN. */
async function fetchDefaultType(
  session: OpenbisSession,
  kind: TypedEntityKind,
  place: EntityPlace,
) {
  if (kind !== "OBJECT" || place.kind !== "COLLECTION") return undefined;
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
 * Loads the types a new entity can have, and which of them the
 * place uses already.
 *
 * @param placeId See `toPlaceId`. A place where the user cannot create the
 *   entity counts as none.
 * @param parentId permId of the object the new one is made from; the same
 *   applies if it takes no children
 */
export async function fetchTypeChoice(
  session: OpenbisSession,
  kind: TypedEntityKind,
  placeId?: string,
  parentId?: string,
): Promise<EntityTypeChoice> {
  const [types, place, parent] = await Promise.all([
    fetchTypes(session, kind),
    placeId ? fetchPlace(session, kind, placeId) : null,
    parentId ? fetchParent(session, parentId) : null,
  ]);
  const [counts, defaultType] = place
    ? await Promise.all([
        countTypes(
          session,
          kind,
          place,
          types.map(({ code }) => code),
        ),
        fetchDefaultType(session, kind, place),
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
