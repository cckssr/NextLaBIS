"use client";

import {
  Box,
  Group,
  SegmentedControl,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import { useDisplayTimeZone } from "@/lib/properties/format/displayTimeZoneContext";
import { toAdvanced, toSimple } from "@/lib/search/advanced/convertQuery";
import { formatQuery } from "@/lib/search/advanced/queryText";
import type { LoadKindProperties, SearchPageData } from "@/lib/search/model";
import {
  canSearch,
  hasTypes,
  isPlaceFilter,
  needsKind,
  SEARCH_KINDS,
  searchHref,
  type SearchQuery,
} from "@/lib/search/searchQuery";
import { hasTooManyWords, MAX_WORDS } from "@/lib/search/searchWords";
import {
  requestFilterChoices,
  requestKindProperties,
} from "@/lib/search/searchRequests";
import { AdvancedExamples } from "./advanced/AdvancedExamples.client";
import { AdvancedSearch } from "./advanced/AdvancedSearch.client";
import { ColumnPicker } from "./ColumnPicker.client";
import { FilterBar } from "./FilterBar.client";
import { SearchField } from "./SearchField.client";
import { SearchKindNav } from "./SearchKindNav.client";
import { SearchResults } from "./SearchResults.client";
import { SearchTips } from "./SearchTips.client";

export interface SearchPageProps extends SearchPageData {
  /** Loads the properties for an advanced search. */
  onLoadProperties?: LoadKindProperties;
}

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
  advanced,
  result,
  onLoadProperties = requestKindProperties,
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

  const kind = hasTypes(query.kind) ? query.kind : "OBJECT";
  /** The same without the form, if text and filters can say it. */
  const simple = advanced && toSimple(query, advanced.tree, advanced.fields);

  const switchMode = (mode: string) => {
    if (mode === "advanced")
      search(
        toAdvanced(
          { ...query, timeZone, text, kind: result?.kind ?? query.kind },
          fields,
        ),
      );
    else if (simple) {
      setText(simple.text);
      search(simple);
    }
  };

  return (
    <Stack gap="md">
      {/* The title, and the way to the other form. */}
      <Group justify="space-between" gap="xs">
        <Title order={1}>Search</Title>
        <Tooltip
          label="These conditions are possible only in the advanced search"
          disabled={!advanced || simple !== null}
          events={{ hover: true, focus: true, touch: true }}
        >
          <SegmentedControl
            size="xs"
            aria-label="Kind of search"
            data={[
              {
                value: "simple",
                label: "Simple",
                disabled: advanced !== null && simple === null,
              },
              { value: "advanced", label: "Advanced" },
            ]}
            value={wanted.where === null ? "simple" : "advanced"}
            onChange={switchMode}
          />
        </Tooltip>
      </Group>
      {/* All of an advanced search. */}
      {advanced && (
        <AdvancedSearch
          kind={kind}
          form={advanced}
          isLoading={isLoading}
          onLoadChoices={requestFilterChoices}
          onLoadProperties={onLoadProperties}
          onSearch={(ofKind, tree) =>
            search({ kind: ofKind, where: formatQuery(tree), timeZone })
          }
        />
      )}
      {/* What to search for. */}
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
          <Group justify="flex-end" gap="xs">
            {/* Kinds of entities, with the number of results. */}
            {query.where === null && (
              <Box mr="auto">
                <SearchKindNav query={query} result={result} />
              </Box>
            )}
            {/* Properties to show in the table. */}
            {hasTypes(result.kind) && (
              <ColumnPicker
                kind={result.kind}
                columns={query.columns}
                onLoadProperties={onLoadProperties}
                onChange={(next) =>
                  search({ kind: result.kind, columns: next })
                }
              />
            )}
          </Group>
          {/* The results of one kind. */}
          <SearchResults
            query={query}
            columns={columns}
            result={result}
            isLoading={isLoading}
            onChange={search}
          />
        </>
      ) : advanced ? (
        problems.length === 0 && <AdvancedExamples />
      ) : (
        <SearchTips isTooShort={query.text !== "" && !canSearch(query)} />
      )}
    </Stack>
  );
}
