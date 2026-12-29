import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type {
  EntityTypeRef,
  OpenbisEntityKind,
} from "@/lib/model/OpenBISModel";
import type { PropertyAssignment } from "@/lib/properties/model";
import type { SearchOptions } from "@/lib/search/model";
import {
  chosenTypes,
  commonAssignments,
  splitExcluded,
} from "@/lib/search/searchFilters";
import type { SearchQuery } from "@/lib/search/searchQuery";
import { relationsOf } from "@/lib/search/searchRelations";
import { parseEntityHref } from "@/lib/utils/entityHref";
import type { EntityTypeDto, SearchResultDto } from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchEntityPath } from "./fetchEntityPath";
import { fetchPersons, searchAll } from "./fetchFilterChoices";
import { PAGE_TYPE } from "./fetchOptions";
import { fetchOwnTags } from "./fetchOwnTags";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import { toAssignments } from "./toModel";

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

/** The chosen ones have a label; all others are loaded when they are needed. */
const fetchChosen = async (
  session: OpenbisSession,
  { filters }: Pick<SearchQuery, "filters">,
) => {
  const valuesOf = (...ids: string[]) =>
    filters
      .filter(({ id }) => ids.includes(id))
      .map(({ value }) => splitExcluded(value).value);
  const [places, persons] = await Promise.all([
    Promise.all(
      valuesOf("in")
        .flatMap((href) => parseEntityHref(href) ?? [])
        .map(async ({ kind, id }) =>
          (await fetchEntityPath(session, kind, id)).slice(-1),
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
  const [
    ofObjects,
    ofCollections,
    ofDatasets,
    assignments,
    related,
    chosen,
    tags,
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
    fetchChosen(session, query),
    fetchOwnTags(session),
  ]);
  return {
    types: {
      OBJECT: ofObjects,
      COLLECTION: ofCollections,
      DATASET: ofDatasets,
    },
    assignments,
    related: Object.fromEntries(related),
    ...chosen,
    tags: tags.toSorted((a, b) => a.localeCompare(b)),
  };
}
