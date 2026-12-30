"use client";

import { Button, Group, Text } from "@mantine/core";
import Link from "next/link";

import { ENTITY_KIND_ICONS } from "@/components/shared/entityKindIcons";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { SearchResultPage } from "@/lib/search/model";
import {
  DEFAULT_SEARCH_SORT,
  SEARCH_KINDS,
  searchHref,
  type SearchQuery,
} from "@/lib/search/searchQuery";

const LABELS: Record<OpenbisEntityKind, string> = {
  OBJECT: "Objects",
  COLLECTION: "Collections",
  DATASET: "Datasets",
  PROJECT: "Projects",
  SPACE: "Spaces",
};

export interface SearchKindNavProps {
  query: SearchQuery;
  result: Pick<SearchResultPage, "kind" | "counts">;
}

/**
 * The kinds of entities with the number of results, each a link to them. Kinds
 * without results are left out, except for the one shown. So each link keeps the
 * filters: a kind that lacks one of them has no results.
 */
export function SearchKindNav({ query, result }: SearchKindNavProps) {
  const { kind: current, counts } = result;
  const kinds = SEARCH_KINDS.filter(
    (kind) => counts[kind] > 0 || kind === query.kind,
  );
  if (kinds.length === 0) return null;
  return (
    <Group component="nav" aria-label="Kinds of results" gap={4}>
      {kinds.map((kind) => {
        const Icon = ENTITY_KIND_ICONS[kind];
        const isCurrent = kind === current;
        return (
          <Button
            key={kind}
            component={Link}
            href={searchHref({
              ...query,
              kind,
              sort: DEFAULT_SEARCH_SORT,
              page: 1,
            })}
            // Each one is a search of its own on the server.
            prefetch={false}
            scroll={false}
            size="sm"
            px="xs"
            variant={isCurrent ? "light" : "subtle"}
            aria-current={isCurrent ? "page" : undefined}
            leftSection={<Icon size={16} aria-hidden />}
          >
            {LABELS[kind]}
            <Text span inherit c="dimmed" ml={6}>
              {counts[kind]}
            </Text>
          </Button>
        );
      })}
    </Group>
  );
}
