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
import type { SearchHit, SearchMatch, SearchResult } from "./model";
import { findMatch, MAX_HITS, placeOfIdentifier, rankHits } from "./searchHits";
import { parseSearchWords } from "./searchWords";

/** The values of the properties, as openBIS searches them. */
function valuesOf(
  entity: OpenbisCollection | OpenbisObject | OpenbisDataset,
): SearchMatch[] {
  const { assignments, properties } = getMockProperties(entity);
  return assignments.flatMap(({ propertyType }) => {
    const { code, label, vocabularyTerms = [] } = propertyType;
    return [properties[code] ?? []].flat(2).flatMap((value) => {
      const text = String(value);
      const term = vocabularyTerms.find((t) => t.code === text);
      return (term ? [term.label, text] : [text]).map((t) => ({
        label,
        text: t,
      }));
    });
  });
}

/** Spaces and projects are found only by their code, as in openBIS. */
function placeHit(entity: OpenbisSpace | OpenbisProject) {
  const { kind, permId, code } = entity;
  const place =
    entity.kind === "PROJECT" ? placeOfIdentifier(entity.identifier) : "";
  return { hit: { kind, permId, code, name: null, place }, values: [] };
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
  const hit = { kind, permId, code, name, typeCode: type.code };
  return { hit: { ...hit, place: place ?? "" }, values: valuesOf(entity) };
}

/** The word starts a word of the text. */
const startsWordIn = (text: string, word: string) => {
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    if (i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1])) return true;
  }
  return false;
};

function matches(
  { hit, values }: { hit: Omit<SearchHit, "match">; values: SearchMatch[] },
  words: readonly string[],
) {
  const names = [hit.code, hit.name ?? ""].map((text) => text.toLowerCase());
  const isPlace = hit.kind === "SPACE" || hit.kind === "PROJECT";
  const others = isPlace
    ? []
    : [
        hit.permId,
        hit.typeCode ?? "",
        `${hit.place}/${hit.code}`,
        ...values.map(({ text }) => text),
      ].map((text) => text.toLowerCase());
  return words
    .map((word) => word.toLowerCase())
    .every(
      (word) =>
        names.some((text) => text.includes(word)) ||
        others.some((text) => startsWordIn(text, word)),
    );
}

/** See `searchEntities`. */
export function searchEntitiesMock(text: string): SearchResult {
  const words = parseSearchWords(text);
  if (words.length === 0) return { hits: [], hasMore: false };
  const found = [
    ...[...getMockSpaces(), ...getMockProjects()].map(placeHit),
    ...[...getMockCollections(), ...getMockObjects(), ...getMockDatasets()].map(
      entityHit,
    ),
  ]
    .filter((candidate) => matches(candidate, words))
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
