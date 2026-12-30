import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";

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
}

/** What the search page shows. */
export interface SearchResultPage {
  /** The kind of the rows. */
  kind: OpenbisEntityKind;
  /** How many entities of each kind match. */
  counts: Record<OpenbisEntityKind, number>;
  /** One page of them. */
  rows: SearchRow[];
}

export type SearchEntities = (text: string) => Promise<SearchResult>;
