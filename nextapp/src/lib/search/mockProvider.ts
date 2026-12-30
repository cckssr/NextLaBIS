// Mock data provider for the search
// This will be replaced with real openBIS API calls in Phase 2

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
  OpenbisCollection,
  OpenbisDataset,
  OpenbisObject,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";
import type { SearchResult, SearchResultPage } from "./model";
import {
  findMatch,
  idsOf,
  MAX_HITS,
  placeOfIdentifier,
  rankHits,
} from "./searchHits";
import {
  SEARCH_KINDS,
  SEARCH_PAGE_SIZE,
  type SearchQuery,
} from "./searchQuery";
import { toSearchValues } from "./searchValues";
import { parseSearchWords } from "./searchWords";

/** Spaces and projects are found only by their code, as in openBIS. */
function placeHit(entity: OpenbisSpace | OpenbisProject) {
  const { kind, permId, code } = entity;
  const place =
    entity.kind === "PROJECT" ? placeOfIdentifier(entity.identifier) : "";
  return {
    hit: { kind, permId, code, name: null, place },
    values: [],
    modificationDate: entity.modificationDate,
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
    values: toSearchValues(assignments, properties),
    modificationDate: entity.modificationDate,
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
      matches(candidate, words, words.length > 1 ? isPartOf : startsWordIn),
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
  modified: ({ modificationDate }) => modificationDate.toISOString(),
};

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** See `getSearchPage`. */
export function getSearchPageMock(query: SearchQuery): SearchResultPage {
  const words = parseSearchWords(query.text);
  const found = getCandidates().filter((candidate) =>
    matches(candidate, words, isPartOf),
  );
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
  const keyOf = SORT_KEY[query.sort.field];
  const direction = query.sort.descending ? -1 : 1;
  const start = (query.page - 1) * SEARCH_PAGE_SIZE;
  const rows = ofKind(kind)
    .sort(
      (a, b) =>
        direction * compare(keyOf(a), keyOf(b)) ||
        compare(a.hit.code, b.hit.code),
    )
    .slice(start, start + SEARCH_PAGE_SIZE)
    .map(({ hit, values, modificationDate }) => ({
      ...hit,
      match: findMatch(hit, values, words),
      modificationDate,
    }));
  return { kind, counts, rows };
}
