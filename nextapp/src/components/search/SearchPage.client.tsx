"use client";

import { Stack, Text, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import type { SearchPageData } from "@/lib/search/model";
import {
  canSearch,
  SEARCH_KINDS,
  searchHref,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { FilterBar } from "./FilterBar.client";
import { SearchField } from "./SearchField.client";
import { SearchKindNav } from "./SearchKindNav.client";
import { SearchResults } from "./SearchResults.client";
import { SearchTips } from "./SearchTips.client";

export type SearchPageProps = SearchPageData;

/**
 * The search page: the text, filters, the kinds of entities, and a table with the
 * results. All of it is in the address, so that a search can be shared, and
 * the back button leads to the search before.
 *
 * Client Component: router and pending state.
 */
export function SearchPage({
  query,
  problems,
  fields,
  result,
}: SearchPageProps) {
  const router = useRouter();
  const timeZone = useDisplayTimeZone();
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
      {/* What else has to match. */}
      <FilterBar
        fields={fields}
        filters={query.filters}
        onChange={(filters) =>
          search({
            filters,
            timeZone,
            // Types belong to the kind that the menu was for.
            ...(filters.some(({ id }) => id === "type") && {
              kind: result?.kind ?? query.kind ?? SEARCH_KINDS[0],
            }),
          })
        }
      />
      {/* Filters of an old or changed link that do not fit. */}
      {problems.length > 0 && (
        <Text size="sm" c="warning" role="alert">
          Left out: {problems.join(" ")}
        </Text>
      )}
      {result ? (
        <>
          {/* Kinds of entities, with the number of results. */}
          <SearchKindNav query={query} result={result} />
          {/* The results of one kind. */}
          <SearchResults
            query={query}
            fields={fields}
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
