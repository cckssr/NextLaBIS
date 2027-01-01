import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type {
  EntityTypeRef,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import type {
  PropertyAssignment,
  PropertyTypeDefinition,
} from "@/lib/properties/model";
import { toKindProperties } from "@/lib/search/advanced/fieldList";
import {
  conditionsOf,
  ME,
  propertyCodesIn,
  type QueryGroup,
} from "@/lib/search/advanced/queryTree";
import type { QueryContext } from "@/lib/search/advanced/resolveQuery";
import type { KindProperties, SearchOptions } from "@/lib/search/model";
import {
  chosenTypes,
  commonAssignments,
  splitExcluded,
} from "@/lib/search/searchFilters";
import { PLACE_KINDS, type SearchQuery } from "@/lib/search/searchQuery";
import { relationsOf } from "@/lib/search/searchRelations";
import type {
  EntityTypeDto,
  PropertyTypeDto,
  Ref,
  SearchResultDto,
} from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchEntityPath } from "./fetchEntityPath";
import { fetchPersons, searchAll } from "./fetchFilterChoices";
import { PAGE_TYPE, PROPERTY_TYPE } from "./fetchOptions";
import { fetchOwnTags } from "./fetchOwnTags";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { fetchSessionUser } from "./session";
import { toAssignments, toPropertyType } from "./toModel";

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

const byCode = (a: { code: string }, b: { code: string }) =>
  a.code.localeCompare(b.code);

/** The types of a kind, without their properties. */
async function fetchTypesOf(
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

async function fetchTypes(
  session: OpenbisSession,
): Promise<SearchOptions["types"]> {
  const [OBJECT, COLLECTION, DATASET] = await Promise.all([
    fetchTypesOf(session, "OBJECT"),
    fetchTypesOf(session, "COLLECTION"),
    fetchTypesOf(session, "DATASET"),
  ]);
  return { OBJECT, COLLECTION, DATASET };
}

const fetchTags = async (session: OpenbisSession) =>
  (await fetchOwnTags(session)).toSorted((a, b) => a.localeCompare(b));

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

/** The chosen ones have a label; all others are loaded when they are needed. */
const fetchChosen = async (
  session: OpenbisSession,
  valuesOf: (...ids: string[]) => string[],
) => {
  const [places, persons] = await Promise.all([
    Promise.all(
      Object.entries(PLACE_KINDS).flatMap(([id, kind]) =>
        valuesOf(id).map(async (permId) =>
          (await fetchEntityPath(session, kind, permId)).slice(-1),
        ),
      ),
    ),
    fetchPersons(session, valuesOf("by", "changedBy")),
  ]);
  return { places: places.flat(), persons };
};

/**
 * Loads what the filters of a search offer. The types that are already chosen
 * decide the properties.
 */
export async function fetchSearchOptions(
  session: OpenbisSession,
  query: Pick<SearchQuery, "kind" | "filters">,
): Promise<SearchOptions> {
  const valuesOf = (...ids: string[]) =>
    query.filters
      .filter(({ id }) => ids.includes(id))
      .map(({ value }) => splitExcluded(value).value);
  const [types, assignments, related, chosen, tags] = await Promise.all([
    fetchTypes(session),
    fetchAssignments(session, query.kind, chosenTypes(query)),
    Promise.all(
      relationsOf(query.kind).map(async ({ id, kind }) => [
        id,
        await fetchAssignments(session, kind, chosenTypes(query, `${id}.`)),
      ]),
    ),
    fetchChosen(session, valuesOf),
    fetchTags(session),
  ]);
  return {
    types,
    assignments,
    related: Object.fromEntries(related),
    ...chosen,
    tags,
  };
}

/** All types of a kind with their properties. */
export async function fetchKindProperties(
  session: OpenbisSession,
  kind: TypedKind,
): Promise<KindProperties> {
  const { name, area } = TYPES[kind];
  const types = await searchAll(
    session,
    `search${name}Types`,
    dto(`${area}.search.${name}TypeSearchCriteria`),
    PAGE_TYPE[kind],
    (reader, ref: Ref<EntityTypeDto>) => ({
      code: reader.read(ref).code,
      assignments: toAssignments(reader, ref),
    }),
  );
  return toKindProperties(types);
}

/** The properties with these codes that the server has, in this order. */
export async function fetchPropertyTypes(
  session: OpenbisSession,
  codes: readonly string[],
): Promise<PropertyTypeDefinition[]> {
  if (codes.length === 0) return [];
  const result = await callOpenbis<Record<string, Ref<PropertyTypeDto>>>(
    session,
    "getPropertyTypes",
    [
      codes.map((permId) => dto("property.id.PropertyTypePermId", { permId })),
      PROPERTY_TYPE,
    ],
  );
  const reader = createDtoReader(result);
  const types = Object.values(result).map((ref) =>
    toPropertyType(reader, reader.read(ref)),
  );
  return types.sort((a, b) => codes.indexOf(a.code) - codes.indexOf(b.code));
}

/** Loads what the conditions of an advanced search are about. */
export async function fetchQueryContext(
  session: OpenbisSession,
  query: QueryGroup,
): Promise<Omit<QueryContext, "timeZone" | "now">> {
  const conditions = conditionsOf(query);
  const valuesOf = (...ids: string[]) => [
    ...new Set(
      conditions
        .filter(({ field }) => ids.includes(field))
        .flatMap(({ values }) => values),
    ),
  ];
  const isAboutMe = valuesOf("by", "changedBy").includes(ME);
  const [types, propertyTypes, chosen, tags, user] = await Promise.all([
    fetchTypes(session),
    fetchPropertyTypes(session, propertyCodesIn(query)),
    fetchChosen(session, (...ids) => valuesOf(...ids).filter((v) => v !== ME)),
    fetchTags(session),
    isAboutMe ? fetchSessionUser(session) : null,
  ]);
  return {
    options: { types, ...chosen, tags },
    propertyTypes,
    userId: user?.userId ?? "",
  };
}
