import type { TaggableKind as TypedKind } from "@/lib/entities/tags";
import type { PropertyTypeDefinition } from "@/lib/properties/model";
import type { SearchPageData } from "../model";
import { withColumns } from "../searchFilters";
import { hasTypes, type SearchQuery } from "../searchQuery";
import { parseQuery } from "./queryText";
import { EMPTY_GROUP, type QueryGroup } from "./queryTree";
import {
  getQueryFields,
  resolveQuery,
  resultColumnsOf,
  type QueryContext,
  type ResolvedGroup,
} from "./resolveQuery";

/** The tree of an advanced search; an empty one if its text has a mistake. */
export function readWhere({ where }: SearchQuery): {
  tree: QueryGroup;
  error?: string;
} {
  const { query, error } = parseQuery(where ?? "");
  return { tree: query ?? EMPTY_GROUP, error };
}

/** The search page without its result, and what to search for. */
export function prepareAdvancedSearch(
  query: SearchQuery,
  { tree, error }: ReturnType<typeof readWhere>,
  context: Omit<QueryContext, "timeZone"> & {
    /** Of the columns that the user chose. */
    chosen: readonly PropertyTypeDefinition[];
  },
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
      problems: error ? [error] : problems,
      fields: [],
      advanced: {
        tree,
        fields: {
          OBJECT: getQueryFields("OBJECT", context),
          COLLECTION: getQueryFields("COLLECTION", context),
          DATASET: getQueryFields("DATASET", context),
        },
      },
      columns: withColumns(
        search ? resultColumnsOf(search) : [],
        context.chosen,
      ),
    },
  };
}
