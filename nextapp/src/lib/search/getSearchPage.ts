import { runAsUser } from "@/lib/auth/getSession";
import { fetchAdvancedSearch } from "@/lib/openbis/fetchAdvancedSearch";
import {
  fetchPropertyTypes,
  fetchSearchOptions,
} from "@/lib/openbis/fetchSearchOptions";
import { fetchSearchPage } from "@/lib/openbis/fetchSearchPage";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getSearchPageDataMock } from "./mockProvider";
import type { SearchPageData } from "./model";
import {
  columnsOf,
  getFilterFields,
  resolveSearch,
  withColumns,
} from "./searchFilters";
import { canSearch, type SearchQuery } from "./searchQuery";

/**
 * The search page: the filters there are, and one page of the results, of one
 * kind and with the number for all kinds. Every word and every filter has to
 * match; any part of a word is enough, unlike in `searchEntities`.
 * Without an openBIS server it searches the mock data.
 */
export async function getSearchPage(
  query: SearchQuery,
): Promise<SearchPageData> {
  if (!getOpenbisServer()) return getSearchPageDataMock(query);
  return runAsUser(async (session) => {
    if (query.where !== null) return fetchAdvancedSearch(session, query);
    const [options, chosen] = await Promise.all([
      fetchSearchOptions(session, query),
      fetchPropertyTypes(session, query.columns),
    ]);
    const { active, ...search } = resolveSearch(query, options);
    const result = canSearch(search.query)
      ? await fetchSearchPage(session, search.query, active)
      : null;
    const fields = getFilterFields(result?.kind ?? query.kind, options);
    const columns = withColumns(columnsOf(active), chosen);
    return { ...search, fields, advanced: null, columns, result };
  });
}
