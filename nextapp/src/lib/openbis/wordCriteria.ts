import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import { isPlainWord } from "@/lib/search/searchWords";
import {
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

/** Any part of a value, and other forms of an English word. */
const inProperties = (word: string) => [
  withAnyPropertyPart(word),
  ...(isPlainWord(word) ? [withAnyPropertyWord(word)] : []),
];

/** Every place where a word can be; each criterion needs a search of its own. */
export const WORD_CRITERIA: Record<TypedKind, (word: string) => unknown[]> = {
  COLLECTION: (word) => [
    withIdentifierPart(word),
    ...inProperties(word),
    withCollectionTypePart(word),
    withPermId(word),
  ],
  OBJECT: (word) => [
    withIdentifierPart(word),
    // The identifier of an object does not name its collection.
    collections(withCodePart(word)),
    ...inProperties(word),
    withObjectTypePart(word),
    withPermId(word),
  ],
  DATASET: (word) => [
    // Also its permId; 20.10 has no search for that.
    withCodePart(word),
    objects(withIdentifierPart(word)),
    collections(withIdentifierPart(word)),
    ...inProperties(word),
    withDatasetTypePart(word),
  ],
};
