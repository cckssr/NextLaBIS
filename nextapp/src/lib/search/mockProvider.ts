// Mock data provider for the search
// This will be replaced with real openBIS API calls in Phase 2

import { commonUsers } from "@/lib/mocks/commonUsers";
import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockProjects,
  getMockSpaces,
} from "@/lib/mocks/mockEntities";
import {
  getMockProperties,
  withMockName,
} from "@/lib/mocks/mockEntityProperties";
import type {
  EntityTypeRef,
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";
import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import { toKindProperties } from "./advanced/fieldList";
import { getOwnTagsMock } from "@/lib/entities/entityActionsMock";
import type {
  ChoiceSource,
  KindProperties,
  SearchPageData,
  SearchOptions,
  SearchResult,
  SimpleResultPage,
  SearchRow,
} from "./model";
import { prepareAdvancedSearch, readWhere } from "./advanced/advancedSearch";
import { matchesQuery, type MockSearch } from "./advanced/matchQueryMock";
import { propertyCodesIn } from "./advanced/queryTree";
import {
  findMatch,
  idsOf,
  MAX_HITS,
  placeOfIdentifier,
  rankHits,
} from "./searchHits";
import {
  canSearch,
  hasTypes,
  PLACE_KINDS,
  SEARCH_KINDS,
  SEARCH_PAGE_SIZE,
  type SearchQuery,
} from "./searchQuery";
import {
  chosenTypes,
  columnsOf,
  commonAssignments,
  getFilterFields,
  resolveSearch,
  canMatch,
  pickValues,
  propertyCodesOf,
  splitExcluded,
  toPersonChoice,
  toPlaceChoice,
  withColumns,
  type FilterChoice,
  type ActiveFilter,
} from "./searchFilters";
import { relationsOf } from "./searchRelations";
import { matchesFilters } from "./searchFilterMock";
import { toSearchValues } from "./searchValues";
import { isSingleWord, parseSearchWords } from "./searchWords";

/** Spaces and projects are found only by their code, as in openBIS. */
function placeHit(entity: OpenbisSpace | OpenbisProject) {
  const { kind, permId, code } = entity;
  const place =
    entity.kind === "PROJECT" ? placeOfIdentifier(entity.identifier) : "";
  return {
    hit: { kind, permId, code, name: null, place },
    entity,
    values: [],
    properties: {},
  };
}

function entityHit(entity: OpenbisCollection | OpenbisObject | OpenbisDataset) {
  const { kind, permId, code, type, name } = withMockName(entity);
  const place =
    entity.kind === "DATASET"
      ? (entity.object ?? entity.collection)?.identifier
      : entity.kind === "OBJECT"
        ? (entity.collection?.identifier ??
          placeOfIdentifier(entity.identifier))
        : placeOfIdentifier(entity.identifier);
  const hit = {
    kind,
    permId,
    code,
    name,
    typeCode: type.code,
    ...(entity.kind === "OBJECT" && { identifier: entity.identifier }),
  };
  const { assignments, properties } = getMockProperties(entity);
  return {
    hit: { ...hit, place: place ?? "" },
    entity,
    values: toSearchValues(assignments, properties),
    properties,
  };
}

type Candidate = ReturnType<typeof placeHit> | ReturnType<typeof entityHit>;

const getCandidates = (): Candidate[] => [
  ...[...getMockSpaces(), ...getMockProjects()].map(placeHit),
  ...[...getMockCollections(), ...getMockObjects(), ...getMockDatasets()].map(
    entityHit,
  ),
];

const isPartOf = (text: string, word: string) => text.includes(word);

/** The word starts a word of the text. */
const startsWordIn = (text: string, word: string) => {
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    if (i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1])) return true;
  }
  return false;
};

/** Every word is in the entity: at the start of a word, or anywhere in it. */
function matches(
  { hit, values }: Candidate,
  words: readonly string[],
  isIn: (text: string, word: string) => boolean,
) {
  const lower = (texts: string[]) => texts.map((text) => text.toLowerCase());
  const names = lower([hit.code, hit.name ?? ""]);
  const isPlace = hit.kind === "SPACE" || hit.kind === "PROJECT";
  const others = isPlace
    ? []
    : lower([
        "typeCode" in hit ? hit.typeCode : "",
        hit.place,
        ...idsOf(hit),
        ...values.map(({ text }) => text),
      ]);
  return lower([...words]).every(
    (word) =>
      names.some((text) => text.includes(word)) ||
      others.some((text) => isIn(text, word)) ||
      (isPlace &&
        word.includes("/") &&
        `${hit.place}/${hit.code}`.toLowerCase().includes(word)),
  );
}

/** See `searchEntities`. */
export function searchEntitiesMock(text: string): SearchResult {
  const words = parseSearchWords(text);
  if (words.length === 0) return { hits: [], hasMore: false };
  const found = getCandidates()
    .filter((candidate) =>
      // As openBIS, see `searchAllKinds`.
      matches(candidate, words, isSingleWord(words) ? startsWordIn : isPartOf),
    )
    .map(({ hit, values }) => ({
      ...hit,
      match: findMatch(hit, values, words),
    }));
  const ranked = rankHits(found, text, words);
  return {
    hits: ranked.slice(0, MAX_HITS),
    hasMore: ranked.length > MAX_HITS,
  };
}

const SORT_KEY: Record<
  SearchQuery["sort"]["field"],
  (candidate: Candidate) => string
> = {
  code: ({ hit }) => hit.code,
  type: ({ hit }) => ("typeCode" in hit ? hit.typeCode : ""),
  modified: ({ entity }) => entity.modificationDate.toISOString(),
};

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const toTypes = (entities: readonly { type: EntityTypeRef }[]) =>
  [...new Map(entities.map(({ type }) => [type.code, type])).values()].sort(
    (a, b) => compare(a.code, b.code),
  );

/** What the filters offer: what the mock entities use. */
function getSearchOptionsMock(
  query: Pick<SearchQuery, "kind" | "filters">,
): SearchOptions {
  const chosen = query.filters.map(({ value }) => splitExcluded(value).value);
  const byKind = {
    COLLECTION: getMockCollections(),
    OBJECT: getMockObjects(),
    DATASET: getMockDatasets(),
  };
  const assignmentsOf = (kind: SearchQuery["kind"], typeCodes: string[]) => {
    const entities = hasTypes(kind) ? byKind[kind] : [];
    return commonAssignments(
      typeCodes
        .flatMap(
          (code) => entities.find(({ type }) => type.code === code) ?? [],
        )
        .map((entity) => getMockProperties(entity).assignments),
    );
  };
  return {
    types: getMockTypes(),
    assignments: assignmentsOf(query.kind, chosenTypes(query)),
    related: Object.fromEntries(
      relationsOf(query.kind).map(({ id, kind }) => [
        id,
        assignmentsOf(kind, chosenTypes(query, `${id}.`)),
      ]),
    ),
    places: getMockPlaces().filter(({ permId }) => chosen.includes(permId)),
    tags: getOwnTagsMock().toSorted(compare),
    persons: getMockPersons().filter(({ userId }) => chosen.includes(userId)),
  };
}

const getMockPlaces = () => [
  ...getMockSpaces(),
  ...getMockProjects(),
  ...getMockCollections(),
];

function getMockPersons() {
  const persons = getCandidates().flatMap(({ entity }) => [
    entity.registrator ?? [],
    ("modifier" in entity && entity.modifier) || [],
  ]);
  return [
    ...new Map(
      persons.flat().map((person) => [person.userId, person]),
    ).values(),
  ];
}

/** See `getFilterChoices`. */
export function getFilterChoicesMock(source: ChoiceSource): FilterChoice[] {
  const choices =
    source === "persons"
      ? getMockPersons().map(toPersonChoice)
      : getMockPlaces()
          .filter(({ kind }) => kind === PLACE_KINDS[source])
          .map(toPlaceChoice);
  return choices.sort((a, b) => compare(a.label, b.label));
}

/** One page of the results. */
export function getSearchPageMock(
  query: SearchQuery,
  filters: readonly ActiveFilter[] = [],
): SimpleResultPage {
  const words = parseSearchWords(query.text);
  const candidates = getCandidates();
  const byId = new Map(
    candidates.map((candidate) => [candidate.hit.permId, candidate]),
  );
  const found = candidates.filter(
    (candidate) =>
      matches(candidate, words, isPartOf) &&
      canMatch(candidate.hit.kind, filters, query.kind) &&
      matchesFilters(candidate, filters, query.timeZone, byId),
  );
  const valueCodes = [...propertyCodesOf(filters), ...query.columns];
  const ofKind = (kind: Candidate["hit"]["kind"]) =>
    found.filter(({ hit }) => hit.kind === kind);
  const counts = {
    SPACE: ofKind("SPACE").length,
    PROJECT: ofKind("PROJECT").length,
    COLLECTION: ofKind("COLLECTION").length,
    OBJECT: ofKind("OBJECT").length,
    DATASET: ofKind("DATASET").length,
  };
  const kind =
    query.kind ?? SEARCH_KINDS.find((k) => counts[k] > 0) ?? SEARCH_KINDS[0];
  return { kind, counts, rows: toRows(ofKind(kind), query, valueCodes) };
}

/** One page of what was found, sorted. */
function toRows(
  found: readonly Candidate[],
  query: SearchQuery,
  valueCodes: readonly string[],
): SearchRow[] {
  const words = parseSearchWords(query.text);
  const keyOf = SORT_KEY[query.sort.field];
  const direction = query.sort.descending ? -1 : 1;
  const start = (query.page - 1) * SEARCH_PAGE_SIZE;
  return found
    .toSorted(
      (a, b) =>
        direction * compare(keyOf(a), keyOf(b)) ||
        compare(a.hit.code, b.hit.code),
    )
    .slice(start, start + SEARCH_PAGE_SIZE)
    .map(({ hit, entity, values, properties }) => ({
      ...hit,
      match: findMatch(hit, values, words),
      modificationDate: entity.modificationDate,
      values: pickValues(properties, valueCodes),
    }));
}

/** An advanced search, see `getSearchPage`. */
function getAdvancedSearchMock(query: SearchQuery): SearchPageData {
  const { tree, error } = readWhere(query);
  const codes = propertyCodesIn(tree);
  const candidates = getCandidates();
  const { kind, search, page } = prepareAdvancedSearch(
    query,
    { tree, error },
    {
      options: {
        types: getMockTypes(),
        places: getMockPlaces(),
        persons: getMockPersons(),
        tags: getOwnTagsMock().toSorted(compare),
      },
      propertyTypes: getMockPropertyTypes().filter(({ code }) =>
        codes.includes(code),
      ),
      chosen: getChosenColumns(query),
      now: new Date(),
      userId: commonUsers.johnDoe.userId,
    },
  );
  if (!search) return { ...page, result: null };
  const mock: MockSearch = {
    timeZone: query.timeZone,
    entities: new Map(candidates.map((c) => [c.hit.permId, c])),
    textsOf: ({ entity: { permId } }) => {
      const candidate = candidates.find(({ hit }) => hit.permId === permId);
      if (!candidate) return [];
      const { hit, values } = candidate;
      return [
        hit.code,
        hit.name ?? "",
        ...idsOf(hit),
        ...values.map(({ text }) => text),
      ];
    },
  };
  const found = candidates.filter(
    (candidate) =>
      candidate.hit.kind === kind && matchesQuery(candidate, search, mock),
  );
  const valueCodes = page.columns.flatMap(
    ({ propertyType }) => propertyType?.code ?? [],
  );
  const rows = toRows(found, query, valueCodes);
  return { ...page, result: { kind, counts: { [kind]: found.length }, rows } };
}

const getMockTypes = () => ({
  COLLECTION: toTypes(getMockCollections()),
  OBJECT: toTypes(getMockObjects()),
  DATASET: toTypes(getMockDatasets()),
});

/** See `getKindProperties`. */
export function getKindPropertiesMock(kind: TypedKind): KindProperties {
  const entities = {
    COLLECTION: getMockCollections(),
    OBJECT: getMockObjects(),
    DATASET: getMockDatasets(),
  }[kind];
  return toKindProperties(
    getMockTypes()[kind].map(({ code }) => {
      const entity = entities.find(({ type }) => type.code === code);
      const assignments = entity ? getMockProperties(entity).assignments : [];
      return { code, assignments };
    }),
  );
}

const getChosenColumns = ({ columns }: SearchQuery) =>
  columns.flatMap(
    (code) => getMockPropertyTypes().find((type) => type.code === code) ?? [],
  );

/** The properties of all types that the mock entities have. */
const getMockPropertyTypes = () => [
  ...new Map(
    [...getMockCollections(), ...getMockObjects(), ...getMockDatasets()]
      .flatMap((entity) => getMockProperties(entity).assignments)
      .map(({ propertyType }) => [propertyType.code, propertyType]),
  ).values(),
];

/** See `getSearchPage`. */
export function getSearchPageDataMock(query: SearchQuery): SearchPageData {
  if (query.where !== null) return getAdvancedSearchMock(query);
  const options = getSearchOptionsMock(query);
  const { active, ...search } = resolveSearch(query, options);
  const result = canSearch(search.query)
    ? getSearchPageMock(search.query, active)
    : null;
  const fields = getFilterFields(result?.kind ?? query.kind, options);
  return {
    ...search,
    fields,
    advanced: null,
    columns: withColumns(columnsOf(active), getChosenColumns(query)),
    result,
  };
}
