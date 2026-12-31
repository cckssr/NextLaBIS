"use client";

import { Button, Group, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import type { FormEvent } from "react";

import { MAX_SEARCH_LENGTH } from "@/lib/search/searchWords";
import { SearchHelpButton } from "./SearchHelpButton.client";
import { SearchTips } from "./SearchTips.client";

export interface SearchFieldProps {
  /** As typed so far. */
  text: string;
  isLoading?: boolean;
  /** Typing is what comes next, e.g. on the empty page. */
  hasInitialFocus?: boolean;
  onChange: (text: string) => void;
  onSearch: () => void;
}

/**
 * Text of the search page. It searches on Enter, not while typing: any part of
 * a word is searched, which takes openBIS longer than the quick search.
 */
export function SearchField({
  text,
  isLoading = false,
  hasInitialFocus = false,
  onChange,
  onSearch,
}: SearchFieldProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearch();
  }

  return (
    <search>
      <Group component="form" gap="xs" wrap="nowrap" onSubmit={handleSubmit}>
        {/* The text, and examples of what it can be. */}
        <TextInput
          flex={1}
          type="search"
          aria-label="Search for"
          placeholder="Name, code, or any text"
          maxLength={MAX_SEARCH_LENGTH}
          autoFocus={hasInitialFocus}
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => onChange(event.currentTarget.value)}
          leftSection={<IconSearch size={16} aria-hidden />}
          rightSection={
            <SearchHelpButton label="How to search">
              <SearchTips />
            </SearchHelpButton>
          }
        />
        <Button type="submit" loading={isLoading}>
          Search
        </Button>
      </Group>
    </search>
  );
}
