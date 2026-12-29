/** What the search page looks for, as it is in its address. */
import { LIST_SORT_FIELDS, type ListSort } from "@/lib/entities/entityList";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityKindPath, parseEntityKind } from "@/lib/utils/entityHref";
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

/** Text searches have no order by relevance, so the newest come first. */
export const DEFAULT_SEARCH_SORT: ListSort = {
  field: "modified",
  descending: true,
};

export interface SearchQuery {
  /** As typed. */
  text: string;
  /** `null` for the first kind with results. */
  kind: OpenbisEntityKind | null;
  sort: ListSort;
  /** From 1. */
  page: number;
}

export const EMPTY_SEARCH: SearchQuery = {
  text: "",
  kind: null,
  sort: DEFAULT_SEARCH_SORT,
  page: 1,
};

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
  return {
    text: (firstParam(params.q) ?? "").slice(0, MAX_SEARCH_LENGTH),
    kind: parseEntityKind(firstParam(params.kind) ?? ""),
    sort: parseSort(firstParam(params.sort)),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** The search page, matching `src/app/(app)/(misc)/search`. */
export function searchHref(query: Partial<SearchQuery>): string {
  const { text, kind, sort, page } = { ...EMPTY_SEARCH, ...query };
  const params = new URLSearchParams();
  if (text.trim()) params.set("q", text.trim());
  if (kind) params.set("kind", entityKindPath(kind).slice(1));
  const { field, descending } = sort;
  if (
    field !== DEFAULT_SEARCH_SORT.field ||
    descending !== DEFAULT_SEARCH_SORT.descending
  )
    params.set("sort", `${descending ? "-" : ""}${field}`);
  if (page > 1) params.set("page", String(page));
  return ["/search", params.toString()].filter(Boolean).join("?");
}

/** Whether there is something to search for. */
export const canSearch = ({ text }: SearchQuery) =>
  parseSearchWords(text).length > 0;
