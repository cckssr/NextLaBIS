import type {
  SearchHit,
  SearchMatch,
  SearchResult,
  SearchRow,
} from "@/lib/search/model";
import { findMatch, MAX_HITS, rankHits } from "@/lib/search/searchHits";
import { DEFAULT_SEARCH_SORT } from "@/lib/search/searchQuery";
import { isSingleWord, parseSearchWords } from "@/lib/search/searchWords";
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
import { ROW, sortBy } from "./fetchOptions";
import { searchKind } from "./fetchSearchPage";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  anyCollections,
  anyDatasets,
  anyObjects,
  anyProjects,
  collections,
  datasets,
  everywhere,
  objects,
  projects,
  spaces,
  withCode,
  withCodePart,
  withIdentifierPart,
  withNamePart,
  withPermId,
} from "./searchCriteria";
import {
  toCollectionHit,
  toDatasetHit,
  toObjectHit,
  toPlaceHit,
  type Hit,
} from "./searchHit";

const FIRST = { from: 0, count: MAX_HITS };

/** A result of the full-text search, with the entity of its kind. */
interface GlobalSearchObjectDto {
  /** One per line: `Property 'Name': …`, `Code: …`. Can be empty. */
  match: string;
  sample: Ref<SampleDto> | null;
  experiment: Ref<ExperimentDto> | null;
  dataSet: Ref<DataSetDto> | null;
}

/** Starts a new entry; the value of a property can have several lines. */
const MATCH_START =
  /^(?:Property '(.*?)'|(?:Code|Identifier|Perm ID|Entity type|Space|Project|Collection|Experiment|Object|Sample)): /;

/** The values that openBIS says it found the words in. */
export function parseMatches(match: string): SearchMatch[] {
  const values: SearchMatch[] = [];
  for (const line of match.split("\n")) {
    const start = MATCH_START.exec(line);
    const last = values.at(-1);
    if (start) {
      const [prefix, property] = start;
      const label = property ?? prefix.slice(0, -2);
      values.push({ label, text: line.slice(prefix.length) });
    } else if (last) last.text += `\n${line}`;
  }
  return values;
}

function toGlobalHit(
  reader: DtoReader,
  { sample, experiment, dataSet }: GlobalSearchObjectDto,
): Hit | null {
  if (sample !== null) return toObjectHit(reader, sample);
  if (experiment !== null) return toCollectionHit(reader, experiment);
  if (dataSet !== null) return toDatasetHit(reader, dataSet);
  return null;
}

/** The entries of a list of results, and whether there are more. */
interface Found {
  hits: SearchHit[];
  hasMore: boolean;
}

/**
 * The full-text search: fast and sorted by relevance, but it finds only the
 * start of a word, and neither spaces nor projects.
 */
async function searchTexts(
  session: OpenbisSession,
  word: string,
): Promise<Found> {
  const result = await callOpenbis<SearchResultDto<GlobalSearchObjectDto>>(
    session,
    "searchGlobally",
    [
      everywhere(word),
      dto("global.fetchoptions.GlobalSearchObjectFetchOptions", {
        ...FIRST,
        match: dto("global.fetchoptions.MatchFetchOptions"),
        sample: ROW.OBJECT,
        experiment: ROW.COLLECTION,
        dataSet: ROW.DATASET,
        sort: dto("global.fetchoptions.GlobalSearchObjectSortOptions", {
          sortings: [
            dto("common.fetchoptions.Sorting", {
              field: "SCORE",
              order: dto("common.fetchoptions.SortOrder", { asc: false }),
            }),
          ],
        }),
      }),
    ],
  );
  const reader = createDtoReader(result);
  const hits = result.objects.flatMap((ref) => {
    const found = reader.read(ref);
    const hit = toGlobalHit(reader, found);
    if (!hit) return [];
    const values = parseMatches(found.match);
    return [{ ...hit, match: findMatch(hit, values, [word]) }];
  });
  return { hits, hasMore: result.totalCount > result.objects.length };
}

/** Entities of one kind whose code or name has all the words. */
async function searchNames<T>(
  session: OpenbisSession,
  method: string,
  criteria: unknown,
  fetchOptions: Record<string, unknown>,
  toHit: (reader: DtoReader, ref: Ref<T>) => Hit,
): Promise<Found> {
  const result = await callOpenbis<SearchResultDto<T>>(session, method, [
    criteria,
    { ...fetchOptions, ...FIRST },
  ]);
  const reader = createDtoReader(result);
  return {
    hits: result.objects.map((ref) => ({ ...toHit(reader, ref), match: null })),
    hasMore: result.totalCount > result.objects.length,
  };
}

/** The browser gets only what the window shows. */
const toHitOfRow = (row: SearchRow): SearchHit => ({
  kind: row.kind,
  permId: row.permId,
  code: row.code,
  name: row.name,
  typeCode: row.typeCode,
  place: row.place,
  identifier: row.identifier,
  match: row.match,
});

/**
 * Entities with all of several words, or with a text in quotes. The full-text search cannot do that: it
 * keeps only those that every word fits equally well, and none for a word like
 * "of".
 */
async function searchValues(
  session: OpenbisSession,
  kind: "OBJECT" | "COLLECTION" | "DATASET",
  text: string,
): Promise<Found> {
  const query = { text, sort: DEFAULT_SEARCH_SORT };
  const { total, rows } = await searchKind(session, kind, query, FIRST);
  return { hits: rows.map(toHitOfRow), hasMore: total > rows.length };
}

/** Only a word with a slash can be a path; others would find whole spaces. */
const withPath = (word: string) =>
  word.includes("/") ? [withIdentifierPart(word)] : [];

const LAST_CHANGED = { field: "MODIFICATION_DATE", descending: true };

/**
 * Finds entities of every kind. A single word is looked up in the full-text
 * search, which finds only the start of a word, and in codes and names.
 */
export async function searchAllKinds(
  session: OpenbisSession,
  text: string,
): Promise<SearchResult> {
  const words = parseSearchWords(text);
  if (words.length === 0) return { hits: [], hasMore: false };

  const inNames = (word: string) => [
    withCodePart(word),
    withNamePart(word),
    withPermId(word),
    ...withPath(word),
  ];
  const searchObjectNames = (criteria: unknown) =>
    searchNames<SampleDto>(
      session,
      "searchSamples",
      criteria,
      { ...ROW.OBJECT, sort: sortBy("sample", LAST_CHANGED) },
      toObjectHit,
    );

  // Of entities that fit equally well, the outer ones come first.
  const found = await Promise.all([
    searchNames<SpaceDto>(
      session,
      "searchSpaces",
      spaces(...words.map(withCodePart)),
      dto("space.fetchoptions.SpaceFetchOptions"),
      (reader, ref) => toPlaceHit(reader, "SPACE", ref),
    ),
    searchNames<ProjectDto>(
      session,
      "searchProjects",
      projects(
        ...words.map((word) =>
          anyProjects(withCodePart(word), ...withPath(word)),
        ),
      ),
      dto("project.fetchoptions.ProjectFetchOptions"),
      (reader, ref) => toPlaceHit(reader, "PROJECT", ref),
    ),
    // The object with exactly this code can be older than many others.
    ...(words.length === 1
      ? [searchObjectNames(objects(withCode(words[0])))]
      : []),
    ...(isSingleWord(words)
      ? [searchTexts(session, words[0])]
      : (["OBJECT", "COLLECTION", "DATASET"] as const).map((kind) =>
          searchValues(session, kind, text),
        )),
    searchNames<ExperimentDto>(
      session,
      "searchExperiments",
      collections(...words.map((word) => anyCollections(...inNames(word)))),
      ROW.COLLECTION,
      toCollectionHit,
    ),
    searchObjectNames(
      objects(...words.map((word) => anyObjects(...inNames(word)))),
    ),
    searchNames<DataSetDto>(
      session,
      "searchDataSets",
      datasets(
        ...words.map((word) =>
          anyDatasets(withCodePart(word), withNamePart(word)),
        ),
      ),
      { ...ROW.DATASET, sort: sortBy("dataset", LAST_CHANGED) },
      toDatasetHit,
    ),
  ]);

  const ranked = rankHits(
    found.flatMap(({ hits }) => hits),
    text,
    words,
  );
  return {
    hits: ranked.slice(0, MAX_HITS),
    hasMore: ranked.length > MAX_HITS || found.some(({ hasMore }) => hasMore),
  };
}
