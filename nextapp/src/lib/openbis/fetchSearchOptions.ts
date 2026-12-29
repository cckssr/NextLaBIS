import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type {
  EntityTypeRef,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import type { PropertyAssignment } from "@/lib/properties/model";
import type { SearchOptions } from "@/lib/search/model";
import { chosenTypes, commonAssignments } from "@/lib/search/searchFilters";
import type { SearchQuery } from "@/lib/search/searchQuery";
import { relationsOf } from "@/lib/search/searchRelations";
import type {
  EntityTypeDto,
  ExperimentDto,
  PersonDto,
  ProjectDto,
  SearchResultDto,
  SpaceDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { PAGE_TYPE, PERSON } from "./fetchOptions";
import { fetchOwnTags } from "./fetchOwnTags";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { collections, projects, spaces } from "./searchCriteria";
import { toAssignments, toPerson, toRef } from "./toModel";

/** How the types of each kind are found. */
const TYPES: Record<
  TypedKind,
  { name: string; area: string; entityKind: string }
> = {
  OBJECT: { name: "Sample", area: "sample", entityKind: "SAMPLE" },
  COLLECTION: {
    name: "Experiment",
    area: "experiment",
    entityKind: "EXPERIMENT",
  },
  DATASET: { name: "DataSet", area: "dataset", entityKind: "DATA_SET" },
};

/** Everything a search finds, each translated. */
async function searchAll<TDto, T>(
  session: OpenbisSession,
  method: string,
  criteria: unknown,
  fetchOptions: unknown,
  translate: (reader: DtoReader, ref: TDto) => T,
): Promise<T[]> {
  const result = await callOpenbis<{ objects: TDto[] }>(session, method, [
    criteria,
    fetchOptions,
  ]);
  const reader = createDtoReader(result);
  return result.objects.map((ref) => translate(reader, ref));
}

const byCode = (a: { code: string }, b: { code: string }) =>
  a.code.localeCompare(b.code);

/** The types of a kind, without their properties. */
async function fetchTypes(
  session: OpenbisSession,
  kind: TypedKind,
): Promise<EntityTypeRef[]> {
  const { name, area } = TYPES[kind];
  const types = await searchAll(
    session,
    `search${name}Types`,
    dto(`${area}.search.${name}TypeSearchCriteria`),
    dto(`${area}.fetchoptions.${name}TypeFetchOptions`),
    (reader, ref: SearchResultDto<EntityTypeDto>["objects"][number]) => {
      const { code, description } = reader.read(ref);
      return { code, description: description || undefined };
    },
  );
  return types.sort(byCode);
}

/** The properties that all of these types have; unknown types count as none. */
async function fetchAssignments(
  session: OpenbisSession,
  kind: OpenbisEntityKind | null,
  codes: readonly string[],
): Promise<PropertyAssignment[]> {
  if (codes.length === 0 || !kind || kind === "SPACE" || kind === "PROJECT")
    return [];
  const { name, entityKind } = TYPES[kind];
  const result = await callOpenbis<Record<string, EntityTypeDto>>(
    session,
    `get${name}Types`,
    [
      codes.map((permId) =>
        dto("entitytype.id.EntityTypePermId", { permId, entityKind }),
      ),
      PAGE_TYPE[kind],
    ],
  );
  const reader = createDtoReader(result);
  return commonAssignments(
    Object.values(result).map((type) => toAssignments(reader, type)),
  );
}

type Place = SearchOptions["places"][number];

/** All spaces, projects, and collections, in the order of their paths. */
async function fetchPlaces(session: OpenbisSession): Promise<Place[]> {
  const found = await Promise.all([
    searchAll(
      session,
      "searchSpaces",
      spaces(),
      dto("space.fetchoptions.SpaceFetchOptions"),
      (reader, ref: SearchResultDto<SpaceDto>["objects"][number]): Place =>
        toRef(reader, "SPACE", ref),
    ),
    searchAll(
      session,
      "searchProjects",
      projects(),
      dto("project.fetchoptions.ProjectFetchOptions"),
      (reader, ref: SearchResultDto<ProjectDto>["objects"][number]): Place =>
        toRef(reader, "PROJECT", ref),
    ),
    searchAll(
      session,
      "searchExperiments",
      collections(),
      dto("experiment.fetchoptions.ExperimentFetchOptions"),
      (reader, ref: SearchResultDto<ExperimentDto>["objects"][number]): Place =>
        toRef(reader, "COLLECTION", ref),
    ),
  ]);
  const pathOf = ({ identifier, code }: Place) => identifier ?? `/${code}`;
  return found
    .flat()
    .map(({ kind, permId, code, identifier }) => ({
      kind,
      permId,
      code,
      identifier,
    }))
    .sort((a, b) => pathOf(a).localeCompare(pathOf(b)));
}

/**
 * Loads what the filters of a search offer. The types that are already chosen
 * decide the properties.
 */
export async function fetchSearchOptions(
  session: OpenbisSession,
  query: Pick<SearchQuery, "kind" | "filters">,
): Promise<SearchOptions> {
  const [
    ofObjects,
    ofCollections,
    ofDatasets,
    assignments,
    related,
    places,
    tags,
    persons,
  ] = await Promise.all([
    fetchTypes(session, "OBJECT"),
    fetchTypes(session, "COLLECTION"),
    fetchTypes(session, "DATASET"),
    fetchAssignments(session, query.kind, chosenTypes(query)),
    Promise.all(
      relationsOf(query.kind).map(async ({ id, kind }) => [
        id,
        await fetchAssignments(session, kind, chosenTypes(query, `${id}.`)),
      ]),
    ),
    fetchPlaces(session),
    fetchOwnTags(session),
    searchAll(
      session,
      "searchPersons",
      dto("person.search.PersonSearchCriteria"),
      PERSON,
      (reader, ref: SearchResultDto<PersonDto>["objects"][number]) =>
        toPerson(reader, ref),
    ),
  ]);
  return {
    types: {
      OBJECT: ofObjects,
      COLLECTION: ofCollections,
      DATASET: ofDatasets,
    },
    assignments,
    related: Object.fromEntries(related),
    places,
    tags: tags.toSorted((a, b) => a.localeCompare(b)),
    persons: persons.filter((person) => person !== undefined),
  };
}
