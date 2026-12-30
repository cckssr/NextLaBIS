/** What the search page looks for, as it is in its address. */
import { LIST_SORT_FIELDS, type ListSort } from "@/lib/entities/entityList";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import {
  entityKindPath,
  parseEntityKind,
  type EntityPageId,
} from "@/lib/utils/entityHref";
import { firstParam } from "@/lib/utils/firstParam";
import { MAX_SEARCH_LENGTH, parseSearchWords } from "./searchWords";

/** Most searched for first; without a choice, the first one with results is shown. */
export const SEARCH_KINDS: readonly OpenbisEntityKind[] = [
  "OBJECT",
  "COLLECTION",
  "DATASET",
  "PROJECT",
  "SPACE",
];

/** Results on one page. */
export const SEARCH_PAGE_SIZE = 50;

/** openBIS counts results with 32 bits; no search has that many pages. */
const MAX_PAGE = 1_000_000;

/** Text searches have no order by relevance, so the newest come first. */
export const DEFAULT_SEARCH_SORT: ListSort = {
  field: "modified",
  descending: true,
};

/** One filter; `searchFilters.ts` says which there are and what they mean. */
export interface SearchFilter {
  /** `type`, `space`, …, or `p.CODE` for a property. */
  id: string;
  /** `A,B` for several choices, `2..8` for a range, otherwise a text. */
  value: string;
}

export interface SearchQuery {
  /** As typed. */
  text: string;
  /** Every one has to match; each `id` is there only once. */
  filters: SearchFilter[];
  /** Of the days in filters (IANA name), so that a link has the same results. */
  timeZone: string;
  /** `null` for the first kind with results. */
  kind: OpenbisEntityKind | null;
  sort: ListSort;
  /** From 1. */
  page: number;
}

const DEFAULT_TIME_ZONE = "UTC";

export const EMPTY_SEARCH: SearchQuery = {
  text: "",
  filters: [],
  timeZone: DEFAULT_TIME_ZONE,
  kind: null,
  sort: DEFAULT_SEARCH_SORT,
  page: 1,
};

export const PROPERTY_PREFIX = "p.";

/** The filters for where an entity is, from the outside in. */
export const PLACE_KINDS = {
  space: "SPACE",
  project: "PROJECT",
  collection: "COLLECTION",
} as const;

export const isPlaceFilter = (id: string): id is keyof typeof PLACE_KINDS =>
  Object.hasOwn(PLACE_KINDS, id);

const COMMON_FILTERS = ["tag", "created", "modified", "by", "changedBy"];

/** Types and their properties belong to one kind of entities. */
export const isOfKind = (id: string) =>
  id === "type" || id.startsWith(PROPERTY_PREFIX);

const isFilter = (id: string) =>
  COMMON_FILTERS.includes(id) || isPlaceFilter(id) || isOfKind(id);

/** The same search in another kind, without what only the old one has. */
export const withKind = (
  query: SearchQuery,
  kind: OpenbisEntityKind | null,
): SearchQuery =>
  kind === query.kind
    ? query
    : {
        ...query,
        kind,
        filters: query.filters.filter(({ id }) => !isOfKind(id)),
      };

/**
 * The filters with another value for one of them, `null` to remove it. The
 * properties go with the type.
 */
export function setFilter(
  filters: readonly SearchFilter[],
  id: string,
  value: string | null,
): SearchFilter[] {
  if (value === null)
    return filters.filter(
      (filter) => filter.id !== id && !(id === "type" && isOfKind(filter.id)),
    );
  return filters.some((filter) => filter.id === id)
    ? filters.map((filter) => (filter.id === id ? { id, value } : filter))
    : [...filters, { id, value }];
}

/** Each filter is a criterion for the server. */
const MAX_FILTERS = 20;

/** Without a kind, or with one without types, there are only the common ones. */
function parseFilters(
  params: SearchParams,
  kind: OpenbisEntityKind | null,
): SearchFilter[] {
  const hasTypes = kind !== null && kind !== "SPACE" && kind !== "PROJECT";
  return Object.entries(params)
    .filter(([id]) => isFilter(id) && (hasTypes || !isOfKind(id)))
    .map(([id, value]) => ({ id, value: firstParam(value)?.trim() ?? "" }))
    .filter(({ value }) => value)
    .slice(0, MAX_FILTERS);
}

function parseTimeZone(name: string | undefined): string {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return name || DEFAULT_TIME_ZONE;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

type SearchParams = Record<string, string | string[] | undefined>;

/** `code`, or `-code` for the other direction. */
function parseSort(param: string | undefined): ListSort {
  const descending = param?.startsWith("-") ?? false;
  const name = descending ? param?.slice(1) : param;
  const field = LIST_SORT_FIELDS.find((known) => known === name);
  return field ? { field, descending } : DEFAULT_SEARCH_SORT;
}

/** Reads the address made by `searchHref`; what makes no sense is left out. */
export function parseSearchQuery(params: SearchParams): SearchQuery {
  const page = Number(firstParam(params.page));
  const kind = parseEntityKind(firstParam(params.kind) ?? "");
  return {
    text: (firstParam(params.q) ?? "").slice(0, MAX_SEARCH_LENGTH),
    filters: parseFilters(params, kind),
    timeZone: parseTimeZone(firstParam(params.tz)),
    kind,
    sort: parseSort(firstParam(params.sort)),
    page: Number.isInteger(page) && page > 0 && page <= MAX_PAGE ? page : 1,
  };
}

/** The search page, matching `src/app/(app)/(misc)/search`. */
export function searchHref(query: Partial<SearchQuery>): string {
  const { text, filters, timeZone, kind, sort, page } = {
    ...EMPTY_SEARCH,
    ...query,
  };
  const params = new URLSearchParams();
  if (text.trim()) params.set("q", text.trim());
  if (kind) params.set("kind", entityKindPath(kind).slice(1));
  for (const { id, value } of filters) params.set(id, value);
  if (filters.length > 0 && timeZone !== DEFAULT_TIME_ZONE)
    params.set("tz", timeZone);
  const { field, descending } = sort;
  if (
    field !== DEFAULT_SEARCH_SORT.field ||
    descending !== DEFAULT_SEARCH_SORT.descending
  )
    params.set("sort", `${descending ? "-" : ""}${field}`);
  if (page > 1) params.set("page", String(page));
  return ["/search", params.toString()].filter(Boolean).join("?");
}

/** Whether entities can be in it; an object is no place for a search. */
export const isSearchPlace = ({ kind }: EntityPageId) =>
  kind === "SPACE" || kind === "PROJECT" || kind === "COLLECTION";

/** The search in a space, project, or collection; without a text, all of it. */
export const searchInHref = ({ kind, id }: EntityPageId, text = "") =>
  searchHref({
    text,
    filters: [{ id: entityKindPath(kind).slice(1), value: id }],
  });

/** The entities of a kind that the user gave this tag. */
export const searchTagHref = (kind: OpenbisEntityKind, tag: string) =>
  searchHref({ kind, filters: [{ id: "tag", value: tag }] });

/** Whether there is something to search for. */
export const canSearch = ({ text, filters }: SearchQuery) =>
  parseSearchWords(text).length > 0 || filters.length > 0;
