"use client";

import { Anchor, Stack, Text } from "@mantine/core";
import Link from "next/link";

import { searchHref } from "@/lib/search/searchQuery";
import { SEARCH_TIPS, SEARCHED_FIELDS } from "@/lib/search/searchTips";
import { MIN_SEARCH_LENGTH } from "@/lib/search/searchWords";
import classes from "./SearchTips.module.css";

export interface SearchTipsProps {
  /** The text has too few letters to search for. */
  isTooShort?: boolean;
}

/** How to search, in a few examples; each one is a link to its results. */
export function SearchTips({ isTooShort = false }: SearchTipsProps) {
  return (
    <Stack gap="xs">
      {/* Why there are no results. */}
      {isTooShort && (
        <Text size="sm" role="status">
          Type at least {MIN_SEARCH_LENGTH} letters or digits.
        </Text>
      )}
      {/* Example on the left, what it finds on the right. */}
      <dl className={classes.tips}>
        {SEARCH_TIPS.map(({ example, tip }) => (
          <div key={example} className={classes.tip}>
            <dt>
              <Anchor
                component={Link}
                href={searchHref({ text: example })}
                prefetch={false}
                size="sm"
              >
                {example}
              </Anchor>
            </dt>
            <Text component="dd" size="sm" c="dimmed" m={0}>
              {tip}
            </Text>
          </div>
        ))}
      </dl>
      {/* Where the words are looked up. */}
      <Text size="sm" c="dimmed">
        {SEARCHED_FIELDS} Upper and lower case make no difference.
      </Text>
    </Stack>
  );
}
