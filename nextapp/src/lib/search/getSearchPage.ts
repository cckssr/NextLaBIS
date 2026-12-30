import { runAsUser } from "@/lib/auth/getSession";
import { fetchSearchPage } from "@/lib/openbis/fetchSearchPage";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getSearchPageMock } from "./mockProvider";
import type { SearchResultPage } from "./model";
import { canSearch, type SearchQuery } from "./searchQuery";

/**
 * One page of the results of a search, for the search page: of one kind, with
 * the number for all kinds. Every word has to match, in any order; any part of
 * a word is enough, unlike in `searchEntities`.
 * Without an openBIS server it searches the mock data.
 *
 * @returns `null` if there is nothing to search for
 */
export async function getSearchPage(
  query: SearchQuery,
): Promise<SearchResultPage | null> {
  if (!canSearch(query)) return null;
  if (!getOpenbisServer()) return getSearchPageMock(query);
  return runAsUser((session) => fetchSearchPage(session, query));
}
