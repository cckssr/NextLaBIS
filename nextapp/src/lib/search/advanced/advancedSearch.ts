import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type { SearchPageData } from "../model";
import { hasTypes, type SearchQuery } from "../searchQuery";
import { parseQuery } from "./queryText";
import type { QueryGroup } from "./queryTree";
import {
  getQueryFields,
  resolveQuery,
  resultColumnsOf,
  type QueryContext,
  type ResolvedGroup,
} from "./resolveQuery";

/** The tree of an advanced search, or what is wrong with its text. */
export function readWhere(
  query: SearchQuery,
):
  | { tree: QueryGroup; page?: undefined }
  | { tree: null; page: SearchPageData } {
  const { query: tree, error } = parseQuery(query.where ?? "");
  if (tree) return { tree };
  const page = { query, problems: [error], fields: [], columns: [] };
  return { tree: null, page: { ...page, result: null } };
}

/** The search page without its result, and what to search for. */
export function prepareAdvancedSearch(
  query: SearchQuery,
  tree: QueryGroup,
  context: Omit<QueryContext, "timeZone">,
): {
  kind: TypedKind;
  search: ResolvedGroup | null;
  page: Omit<SearchPageData, "result">;
} {
  const kind = hasTypes(query.kind) ? query.kind : "OBJECT";
  const { query: search, problems } = resolveQuery(kind, tree, {
    ...context,
    timeZone: query.timeZone,
  });
  return {
    kind,
    search,
    page: {
      query,
      problems,
      fields: getQueryFields(kind, context),
      columns: search ? resultColumnsOf(search) : [],
    },
  };
}
