import {
  prepareAdvancedSearch,
  readWhere,
} from "@/lib/search/advanced/advancedSearch";
import type { SearchPageData } from "@/lib/search/model";
import { SEARCH_PAGE_SIZE, type SearchQuery } from "@/lib/search/searchQuery";
import { toQueryCriteria } from "./advancedCriteria";
import { fetchPropertyTypes, fetchQueryContext } from "./fetchSearchOptions";
import { searchKind } from "./fetchSearchPage";
import type { OpenbisSession } from "./rpc";

/** The search page for an advanced search: one page of the results. */
export async function fetchAdvancedSearch(
  session: OpenbisSession,
  query: SearchQuery,
): Promise<SearchPageData> {
  const { tree, error } = readWhere(query);
  const [fetched, chosen] = await Promise.all([
    fetchQueryContext(session, tree),
    fetchPropertyTypes(session, query.columns),
  ]);
  const context = { ...fetched, chosen, now: new Date() };
  const { kind, search, page } = prepareAdvancedSearch(
    query,
    { tree, error },
    context,
  );
  if (!search) return { ...page, result: null };
  const { total, rows } = await searchKind(
    session,
    kind,
    query,
    { from: (query.page - 1) * SEARCH_PAGE_SIZE, count: SEARCH_PAGE_SIZE },
    {
      criteria: [toQueryCriteria(kind, search, query.timeZone)],
      valueCodes: page.columns.flatMap(
        ({ propertyType }) => propertyType?.code ?? [],
      ),
    },
  );
  return { ...page, result: { kind, counts: { [kind]: total }, rows } };
}
