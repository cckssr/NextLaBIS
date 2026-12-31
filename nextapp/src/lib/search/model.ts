import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type {
  EntityRef,
  EntityTypeRef,
  OpenbisEntityKind,
  OpenbisPermId,
  PersonRef,
} from "@/lib/model/OpenBISModel";
import type {
  PropertyAssignment,
  RawPropertyValues,
} from "@/lib/properties/model";
import type { FilterChoice, FilterField } from "./searchFilters";
import type { SearchQuery } from "./searchQuery";
import type { RelationId } from "./searchRelations";

/** What the search found in a value that the result does not show anyway. */
export interface SearchMatch {
  /** Of the property, e.g. "Core material". */
  label: string;
  /** The value, or the part of a long one around the match. */
  text: string;
}

/** An entity the search found. */
export interface SearchHit {
  kind: OpenbisEntityKind;
  permId: OpenbisPermId;
  code: string;
  /** `null` if the entity has no name; the code is shown then. */
  name: string | null;
  /** Spaces and projects have no type. */
  typeCode?: string;
  /** What the entity is in, e.g. `/LAB/PROJECT`; empty for a space. */
  place: string;
  /** Its path, if that is not the place and the code: an object in a collection. */
  identifier?: string;
  /**
   * Why it was found: `null` if the other fields say it, "elsewhere" if openBIS
   * does not say it, e.g. for the name of a linked object or of a user.
   */
  match: SearchMatch | "elsewhere" | null;
}

export interface SearchResult {
  /** The best ones first. */
  hits: SearchHit[];
  /** More entities match than there are hits. */
  hasMore: boolean;
}

/** A result as the search page lists it. */
export interface SearchRow extends SearchHit {
  modificationDate: Date;
  /** Values of the properties in the filters, by property code. */
  values: RawPropertyValues;
}

/** What the search page shows. */
export interface SearchResultPage {
  /** The kind of the rows. */
  kind: OpenbisEntityKind;
  /**
   * How many entities of each kind match. An advanced search is for one kind,
   * and counts only that.
   */
  counts: Partial<Record<OpenbisEntityKind, number>>;
  /** One page of them. */
  rows: SearchRow[];
}

/** The results of a simple search, which counts all kinds. */
export interface SimpleResultPage extends SearchResultPage {
  counts: Record<OpenbisEntityKind, number>;
}

/** Choices that are loaded when they are needed. */
export const CHOICE_SOURCES = [
  "space",
  "project",
  "collection",
  "persons",
] as const;
export type ChoiceSource = (typeof CHOICE_SOURCES)[number];
export type LoadFilterChoices = (
  source: ChoiceSource,
) => Promise<FilterChoice[]>;

/** What filters offer to choose from. */
export interface SearchOptions {
  types: Record<TypedKind, EntityTypeRef[]>;
  /** The properties that all chosen types have. */
  assignments: PropertyAssignment[];
  /** The same for the chosen types of related entities, e.g. of the parents. */
  related: Partial<Record<RelationId, PropertyAssignment[]>>;
  /** The chosen ones. Without `identifier` for a space. */
  places: Pick<EntityRef, "kind" | "permId" | "code" | "identifier">[];
  /** Those of the user. */
  tags: string[];
  /** The chosen ones. */
  persons: PersonRef[];
}

/** Everything the search page shows. */
export interface SearchPageData {
  /** Without the filters that do not fit. */
  query: SearchQuery;
  /**
   * What is wrong with filters of the address that were left out. With one of
   * them, an advanced search has no result.
   */
  problems: string[];
  /** All filters there are for the kind. */
  fields: FilterField[];
  /** The properties that are searched, to show their values. */
  columns: FilterField[];
  /** `null` if there is nothing to search for. */
  result: SearchResultPage | null;
}

export type SearchEntities = (text: string) => Promise<SearchResult>;
