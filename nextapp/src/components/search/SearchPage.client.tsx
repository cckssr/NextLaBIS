"use client";

import { Stack, Text, Title } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import type { SearchPageData } from "@/lib/search/model";
import {
  canSearch,
  isPlaceFilter,
  needsKind,
  SEARCH_KINDS,
  searchHref,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { hasTooManyWords, MAX_WORDS } from "@/lib/search/searchWords";
import { requestFilterChoices } from "@/lib/search/searchRequests";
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
 * Client Component: router, pending state, and the text being typed.
 */
export function SearchPage({
  query,
  problems,
  fields,
  columns,
  result,
}: SearchPageProps) {
  const router = useRouter();
  const timeZone = useDisplayTimeZone();
  const [isLoading, startLoading] = useTransition();

  /** What is being loaded: another change must not undo the last one. */
  const [wanted, setWanted] = useOptimistic(query);

  const [text, setText] = useState(query.text);
  const [searchedText, setSearchedText] = useState(query.text);
  /** The user can go on typing while the results of this one load. */
  const [sentText, setSentText] = useState<string | null>(null);
  // The back button and links change the text, too.
  if (query.text !== searchedText) {
    setSearchedText(query.text);
    setSentText(null);
    if (query.text !== sentText) setText(query.text);
  }

  function search(patch: Partial<SearchQuery>) {
    if (patch.text !== undefined) setSentText(patch.text.trim());
    startLoading(() => {
      // Another search starts on its first page.
      const next = { ...wanted, page: 1, ...patch };
      setWanted(next);
      router.push(searchHref(next), { scroll: patch.page !== undefined });
    });
  }

  return (
    <Stack gap="md">
      <Title order={1}>Search</Title>
      {/* What to search for; an advanced search has it only in the address. */}
      {query.where === null && (
        <>
          <SearchField
            text={text}
            isLoading={isLoading}
            // Also with only a place, from "Search in this space".
            hasInitialFocus={
              query.text === "" &&
              query.filters.every(({ id }) => isPlaceFilter(id))
            }
            onChange={setText}
            onSearch={() => search({ text })}
          />
          {/* The rest would only cost time on the server. */}
          {hasTooManyWords(query.text) && (
            <Text size="sm" c="warning" role="alert">
              Only the first {MAX_WORDS} words are searched.
            </Text>
          )}
          {/* What else has to match. */}
          <FilterBar
            fields={fields}
            filters={wanted.filters}
            onLoadChoices={requestFilterChoices}
            onChange={(filters) =>
              search({
                // Also what was typed, but not searched for yet.
                text,
                filters,
                timeZone,
                // The menu was for the kind that is shown.
                ...(filters.some(needsKind) && {
                  kind: wanted.kind ?? result?.kind ?? SEARCH_KINDS[0],
                }),
              })
            }
          />
        </>
      )}
      {/* Filters of an old or changed link that do not fit. */}
      {problems.length > 0 && (
        <Text size="sm" c="warning" role="alert">
          {query.where === null ? "Left out:" : "Not searched:"}{" "}
          {problems.join(" ")}
        </Text>
      )}
      {result ? (
        <>
          {/* Kinds of entities, with the number of results. */}
          {query.where === null && (
            <SearchKindNav query={query} result={result} />
          )}
          {/* The results of one kind. */}
          <SearchResults
            query={query}
            columns={columns}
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
