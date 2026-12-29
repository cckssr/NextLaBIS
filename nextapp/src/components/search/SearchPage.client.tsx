"use client";

import { Stack, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { SearchResultPage } from "@/lib/search/model";
import {
  canSearch,
  searchHref,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { SearchField } from "./SearchField.client";
import { SearchKindNav } from "./SearchKindNav.client";
import { SearchResults } from "./SearchResults.client";
import { SearchTips } from "./SearchTips.client";

export interface SearchPageProps {
  query: SearchQuery;
  /** `null` if there is nothing to search for. */
  result: SearchResultPage | null;
}

/**
 * The search page: the text, the kinds of entities, and a table with the
 * results. All of it is in the address, so that a search can be shared, and
 * the back button leads to the search before.
 *
 * Client Component: router and pending state.
 */
export function SearchPage({ query, result }: SearchPageProps) {
  const router = useRouter();
  const [isLoading, startLoading] = useTransition();

  const search = (patch: Partial<SearchQuery>) =>
    startLoading(() => {
      // Another search starts on its first page.
      router.push(searchHref({ ...query, page: 1, ...patch }), {
        scroll: patch.page !== undefined,
      });
    });

  return (
    <Stack gap="md">
      <Title order={1}>Search</Title>
      {/* What to search for. The back button changes it, too. */}
      <SearchField
        key={query.text}
        text={query.text}
        isLoading={isLoading}
        onSearch={(text) => search({ text })}
      />
      {result ? (
        <>
          {/* Kinds of entities, with the number of results. */}
          <SearchKindNav query={query} result={result} />
          {/* The results of one kind. */}
          <SearchResults
            query={query}
            result={result}
            isLoading={isLoading}
            onChange={search}
          />
        </>
      ) : (
        <SearchTips isTooShort={query.text !== "" && !canSearch(query)} />
      )}
    </Stack>
  );
}
