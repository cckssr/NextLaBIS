import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { SearchResultPage, SearchRow } from "@/lib/search/model";
import {
  isForAllKinds,
  pickValues,
  propertyCodesOf,
  type ActiveFilter,
} from "@/lib/search/searchFilters";
import { findMatch } from "@/lib/search/searchHits";
import {
  SEARCH_KINDS,
  SEARCH_PAGE_SIZE,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { toSearchValues } from "@/lib/search/searchValues";
import { parseSearchWords } from "@/lib/search/searchWords";
import type {
  DataSetDto,
  ExperimentDto,
  ProjectDto,
  Ref,
  SampleDto,
  SearchResultDto,
  SpaceDto,
} from "./dto";
import { createDtoReader, type DtoReader } from "./dtoReader";
import { PAGE_TYPE, ROW, sortBy } from "./fetchOptions";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  toCollectionHit,
  toDatasetHit,
  toObjectHit,
  toPlaceHit,
  type Hit,
} from "./searchHit";
import {
  anyProjects,
  collections,
  objects,
  withAnyPropertyPart,
  withAnyPropertyWord,
  withCodePart,
  withCollectionTypePart,
  withDatasetTypePart,
  withIdentifierPart,
  withObjectTypePart,
  withPermId,
} from "./searchCriteria";
import { KIND_CRITERIA, oneOf, toFilterCriteria } from "./searchFilterCriteria";
import { toAssignments, toProperties } from "./toModel";

/** How entities of one kind are searched. */
interface KindSearch {
  method: string;
  /** Every entity that has the word somewhere. */
  withWord: (word: string) => unknown;
  row: Record<string, unknown>;
  sortKind: Parameters<typeof sortBy>[0];
  /** Tells entities with equal values apart; unique within the kind. */
  tieField: "CODE" | "IDENTIFIER";
  toHit: (reader: DtoReader, ref: Ref<unknown>) => Hit;
}

/** Any part of a value, and other forms of an English word. */
const inProperties = (word: string) => [
  withAnyPropertyPart(word),
  withAnyPropertyWord(word),
];

const SEARCH: Record<OpenbisEntityKind, KindSearch> = {
  SPACE: {
    method: "searchSpaces",
    withWord: withCodePart,
    row: dto("space.fetchoptions.SpaceFetchOptions"),
    sortKind: "space",
    tieField: "CODE",
    toHit: (reader, ref) => toPlaceHit(reader, "SPACE", ref as Ref<SpaceDto>),
  },
  PROJECT: {
    method: "searchProjects",
    withWord: (word) =>
      anyProjects(
        withCodePart(word),
        // Only a path, as other words would find whole spaces.
        ...(word.includes("/") ? [withIdentifierPart(word)] : []),
      ),
    row: dto("project.fetchoptions.ProjectFetchOptions"),
    sortKind: "project",
    tieField: "IDENTIFIER",
    toHit: (reader, ref) =>
      toPlaceHit(reader, "PROJECT", ref as Ref<ProjectDto>),
  },
  COLLECTION: {
    method: "searchExperiments",
    withWord: (word) =>
      oneOf("COLLECTION", [
        withIdentifierPart(word),
        ...inProperties(word),
        withCollectionTypePart(word),
        withPermId(word),
      ]),
    row: { ...ROW.COLLECTION, type: PAGE_TYPE.COLLECTION },
    sortKind: "experiment",
    tieField: "IDENTIFIER",
    toHit: (reader, ref) => toCollectionHit(reader, ref as Ref<ExperimentDto>),
  },
  OBJECT: {
    method: "searchSamples",
    withWord: (word) =>
      oneOf("OBJECT", [
        withIdentifierPart(word),
        // The identifier of an object does not name its collection.
        collections(withCodePart(word)),
        ...inProperties(word),
        withObjectTypePart(word),
        withPermId(word),
      ]),
    row: { ...ROW.OBJECT, type: PAGE_TYPE.OBJECT },
    sortKind: "sample",
    tieField: "IDENTIFIER",
    toHit: (reader, ref) => toObjectHit(reader, ref as Ref<SampleDto>),
  },
  DATASET: {
    method: "searchDataSets",
    withWord: (word) =>
      oneOf("DATASET", [
        // Also its permId; 20.10 has no search for that.
        withCodePart(word),
        objects(withIdentifierPart(word)),
        collections(withIdentifierPart(word)),
        ...inProperties(word),
        withDatasetTypePart(word),
      ]),
    row: { ...ROW.DATASET, type: PAGE_TYPE.DATASET },
    sortKind: "dataset",
    tieField: "CODE",
    toHit: (reader, ref) => toDatasetHit(reader, ref as Ref<DataSetDto>),
  },
};

type RowDto = Ref<
  (SpaceDto | ProjectDto | ExperimentDto | SampleDto | DataSetDto) & {
    modificationDate: number;
  }
>;

const SORT_FIELD: Record<SearchQuery["sort"]["field"], string> = {
  code: "CODE",
  type: "TYPE",
  modified: "MODIFICATION_DATE",
};

/** The searched values of an entity; spaces and projects have none. */
function valuesOf(reader: DtoReader, entity: object) {
  if (!("properties" in entity)) return [];
  const typed = entity as ExperimentDto | SampleDto | DataSetDto;
  return toSearchValues(
    toAssignments(reader, typed.type),
    toProperties(reader, typed),
  );
}

/**
 * The results of a kind that have all the words.
 *
 * @param range The rows to load; without it, only the number is found
 * @param filters What else has to match, and the properties the rows need
 */
export async function searchKind(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  { text, sort }: Pick<SearchQuery, "text" | "sort">,
  range?: { from: number; count: number },
  filters: { criteria: unknown[]; valueCodes: string[] } = {
    criteria: [],
    valueCodes: [],
  },
): Promise<{ total: number; rows: SearchRow[] }> {
  const { method, withWord, row, sortKind, tieField, toHit } = SEARCH[kind];
  const { all } = KIND_CRITERIA[kind];
  const words = parseSearchWords(text);
  // Spaces and projects have no type.
  const hasField =
    sort.field !== "type" || (kind !== "SPACE" && kind !== "PROJECT");
  const result = await callOpenbis<{ objects: RowDto[]; totalCount: number }>(
    session,
    method,
    [
      all(...filters.criteria, ...words.map(withWord)),
      range
        ? {
            ...row,
            ...range,
            sort: sortBy(
              sortKind,
              ...(hasField
                ? [
                    {
                      field: SORT_FIELD[sort.field],
                      descending: sort.descending,
                    },
                  ]
                : []),
              { field: tieField },
            ),
          }
        : { "@type": row["@type"], from: 0, count: 0 },
    ],
  );
  const reader = createDtoReader(result as SearchResultDto<unknown>);
  return {
    total: result.totalCount,
    rows: result.objects.map((ref) => {
      const hit = toHit(reader, ref);
      const entity = reader.read(ref);
      return {
        ...hit,
        match: findMatch(hit, valuesOf(reader, entity), words),
        modificationDate: new Date(entity.modificationDate),
        values:
          "properties" in entity
            ? pickValues(
                toProperties(reader, entity as SampleDto),
                filters.valueCodes,
              )
            : {},
      };
    }),
  };
}

/**
 * One page of the results of one kind, and the number for each kind. Unlike the
 * full-text search of `searchAllKinds`, these searches can be counted, sorted,
 * and combined with filters.
 */
export async function fetchSearchPage(
  session: OpenbisSession,
  query: SearchQuery,
  filters: readonly ActiveFilter[] = [],
): Promise<SearchResultPage> {
  const expected = query.kind ?? SEARCH_KINDS[0];
  const valueCodes = propertyCodesOf(filters);
  const search = async (kind: OpenbisEntityKind, withRows: boolean) => {
    const criteria = toFilterCriteria(
      kind,
      // Types and their properties belong to the chosen kind.
      kind === query.kind ? filters : filters.filter(isForAllKinds),
      query.timeZone,
    );
    if (!criteria) return { total: 0, rows: [] };
    const range = {
      from: (query.page - 1) * SEARCH_PAGE_SIZE,
      count: SEARCH_PAGE_SIZE,
    };
    return searchKind(session, kind, query, withRows ? range : undefined, {
      criteria,
      valueCodes,
    });
  };
  const found = Object.fromEntries(
    await Promise.all(
      SEARCH_KINDS.map(async (kind) => [
        kind,
        await search(kind, kind === expected),
      ]),
    ),
  ) as Record<OpenbisEntityKind, Awaited<ReturnType<typeof search>>>;
  const counts = {
    SPACE: found.SPACE.total,
    PROJECT: found.PROJECT.total,
    COLLECTION: found.COLLECTION.total,
    OBJECT: found.OBJECT.total,
    DATASET: found.DATASET.total,
  };
  const kind =
    query.kind ?? SEARCH_KINDS.find((k) => counts[k] > 0) ?? expected;
  const { rows } = kind === expected ? found[kind] : await search(kind, true);
  return { kind, counts, rows };
}
