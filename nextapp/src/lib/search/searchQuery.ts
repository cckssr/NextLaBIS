/** What the search page looks for, as it is in its address. */
import { LIST_SORT_FIELDS, type ListSort } from "@/lib/entities/entityList";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import {
  entityKindPath,
  parseEntityKind,
  type EntityPageId,
} from "@/lib/utils/entityHref";
import { firstParam } from "@/lib/utils/firstParam";
import { relationPrefix } from "./searchRelations";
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

/** More do not fit on a page. */
export const MAX_COLUMNS = 10;

/** openBIS counts results with 32 bits; no search has that many pages. */
const MAX_PAGE = 1_000_000;

/** Text searches have no order by relevance, so the newest come first. */
export const DEFAULT_SEARCH_SORT: ListSort = {
  field: "modified",
  descending: true,
};

/** One filter; `searchFilters.ts` says which there are and what they mean. */
export interface SearchFilter {
  /**
   * `type`, `space`, …, or `p.CODE` for a property. After `parent.`, `child.`, or
   * `object.`, it is about an entity next to the result.
   */
  id: string;
  /**
   * `A,B` for several choices, `2..8` for a range, otherwise a text; with a `!`
   * at the start, what must not match (`splitExcluded`).
   */
  value: string;
}

export interface SearchQuery {
  /**
   * The advanced search as text (`parseQuery`), instead of `text` and
   * `filters`. `null` for the simple one, empty for one without conditions yet.
   */
  where: string | null;
  /** As typed. */
  text: string;
  /** Every one has to match; each `id` is there only once. */
  filters: SearchFilter[];
  /** Of the days in filters (IANA name), so that a link has the same results. */
  timeZone: string;
  /** `null` for the first kind with results. */
  kind: OpenbisEntityKind | null;
  sort: ListSort;
  /** Codes of properties to show, besides those that are searched. */
  columns: string[];
  /** From 1. */
  page: number;
}

const DEFAULT_TIME_ZONE = "UTC";

export const EMPTY_SEARCH: SearchQuery = {
  where: null,
  text: "",
  filters: [],
  timeZone: DEFAULT_TIME_ZONE,
  kind: null,
  sort: DEFAULT_SEARCH_SORT,
  columns: [],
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

const isTypeOrProperty = (id: string) =>
  id === "type" || id.startsWith(PROPERTY_PREFIX);

/** Types, their properties, and relations belong to one kind of entities. */
export const isOfKind = (id: string) =>
  relationPrefix(id) !== "" || isTypeOrProperty(id);

export const EXCLUDED_SIGN = "!";
const isExclusion = ({ value }: SearchFilter) =>
  value.startsWith(EXCLUDED_SIGN);

/** Only the kinds with types can leave out what matches a filter. */
export const hasTypes = (
  kind: OpenbisEntityKind | null,
): kind is "COLLECTION" | "OBJECT" | "DATASET" =>
  kind !== null && kind !== "SPACE" && kind !== "PROJECT";

/** Makes sense only after a kind with types was chosen. */
export const needsKind = (filter: SearchFilter) =>
  isOfKind(filter.id) || isExclusion(filter);

function isFilter(id: string): boolean {
  const prefix = relationPrefix(id);
  const ownId = id.slice(prefix.length);
  if (isTypeOrProperty(ownId)) return true;
  if (prefix) return ownId === "text";
  return COMMON_FILTERS.includes(ownId) || isPlaceFilter(ownId);
}

/**
 * The filters with another value for one of them, `null` to remove it. Without
 * a type, or if it is excluded, its properties go, too.
 */
export function setFilter(
  filters: readonly SearchFilter[],
  id: string,
  value: string | null,
): SearchFilter[] {
  const prefix = relationPrefix(id);
  const isTypeGone =
    id === `${prefix}type` && (value === null || isExclusion({ id, value }));
  const kept = filters.filter(
    (filter) =>
      !(isTypeGone && filter.id.startsWith(`${prefix}${PROPERTY_PREFIX}`)),
  );
  if (value === null) return kept.filter((filter) => filter.id !== id);
  return kept.some((filter) => filter.id === id)
    ? kept.map((filter) => (filter.id === id ? { id, value } : filter))
    : [...kept, { id, value }];
}

/** Each filter is a criterion for the server. */
const MAX_FILTERS = 20;

/** Without a kind, or with one without types, there are only the common ones. */
function parseFilters(
  params: SearchParams,
  kind: OpenbisEntityKind | null,
): SearchFilter[] {
  return Object.entries(params)
    .filter(([id]) => isFilter(id))
    .map(([id, value]) => ({ id, value: firstParam(value)?.trim() ?? "" }))
    .filter((filter) => filter.value && (hasTypes(kind) || !needsKind(filter)))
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

/**
 * Reads the address made by `searchHref`; what makes no sense is left out. So is
 * the kind of a simple search for nothing: without results, the page does not
 * show it, but it would decide which filters there are.
 */
export function parseSearchQuery(params: SearchParams): SearchQuery {
  const page = Number(firstParam(params.page));
  const where = firstParam(params.where) ?? null;
  const kind = parseEntityKind(firstParam(params.kind) ?? "");
  const simple = {
    text: (firstParam(params.q) ?? "").slice(0, MAX_SEARCH_LENGTH),
    filters: parseFilters(params, kind),
    kind,
  };
  const advanced = {
    text: "",
    filters: [],
    kind: hasTypes(kind) ? kind : SEARCH_KINDS[0],
  };
  return {
    where,
    ...(where === null
      ? { ...simple, kind: canSearch(simple) ? kind : null }
      : advanced),
    timeZone: parseTimeZone(firstParam(params.tz)),
    sort: parseSort(firstParam(params.sort)),
    columns: [
      ...new Set((firstParam(params.columns) ?? "").split(",").filter(Boolean)),
    ].slice(0, MAX_COLUMNS),
    page: Number.isInteger(page) && page > 0 && page <= MAX_PAGE ? page : 1,
  };
}

/** The search page, matching `src/app/(app)/(misc)/search`. */
export function searchHref(query: Partial<SearchQuery>): string {
  const { where, text, filters, timeZone, kind, sort, columns, page } = {
    ...EMPTY_SEARCH,
    ...query,
  };
  const params = new URLSearchParams();
  const isSimple = where === null;
  if (isSimple && text.trim()) params.set("q", text.trim());
  if (kind) params.set("kind", entityKindPath(kind).slice(1));
  if (isSimple) for (const { id, value } of filters) params.set(id, value);
  else params.set("where", where);
  if ((where || filters.length > 0) && timeZone !== DEFAULT_TIME_ZONE)
    params.set("tz", timeZone);
  const { field, descending } = sort;
  if (
    field !== DEFAULT_SEARCH_SORT.field ||
    descending !== DEFAULT_SEARCH_SORT.descending
  )
    params.set("sort", `${descending ? "-" : ""}${field}`);
  if (columns.length > 0) params.set("columns", columns.join(","));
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
export const canSearch = ({
  text,
  filters,
}: Pick<SearchQuery, "text" | "filters">) =>
  parseSearchWords(text).length > 0 || filters.length > 0;
