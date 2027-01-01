"use client";

import {
  Button,
  CloseButton,
  Group,
  Kbd,
  Loader,
  Modal,
  Text,
  TextInput,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconAdjustmentsHorizontal,
  IconArrowRight,
  IconHistory,
  IconSearch,
} from "@tabler/icons-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

import type { SearchEntities, SearchResult } from "@/lib/search/model";
import {
  clearRecentSearches,
  readRecentSearches,
  rememberSearch,
} from "@/lib/search/recentSearches";
import { advancedSearchHref } from "@/lib/search/advanced/convertQuery";
import { isExactHit } from "@/lib/search/searchHits";
import {
  isSearchPlace,
  searchHref,
  searchInHref,
} from "@/lib/search/searchQuery";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { SEARCHED_FIELDS } from "@/lib/search/searchTips";
import {
  hasTooManyWords,
  MAX_SEARCH_LENGTH,
  MAX_WORDS,
} from "@/lib/search/searchWords";
import { formatCount } from "@/lib/utils/pluralize";
import classes from "./QuickSearch.module.css";
import { SearchHitLink } from "./SearchHitLink.client";
import { useSearch } from "./useSearch";

/** Where the header has only icons, as in `AppShellContent`. */
const PHONE = "(max-width: 47.99em)";

export interface QuickSearchProps {
  opened: boolean;
  onClose: () => void;
  onSearch: SearchEntities;
  /** Whose recent searches are shown; nobody in particular with mock data. */
  userId?: string;
  /** The entity of the open page; offers to search only in it. */
  page?: EntityPageId | null;
}

/**
 * Search for entities of every kind, in a window above the page; on phones it
 * covers the screen. Searches while the user types.
 *
 * - Enter opens the first result, the arrow keys lead to the others, and to
 *   the search page with all of them.
 * - "Advanced" is always there and leads to the search page, with the text.
 * - The results are links, so that they open in a new tab, and a page with
 *   unsaved changes can ask before it is left.
 * - The browser remembers the texts that led to a result.
 */
export function QuickSearch({ opened, onClose, ...others }: QuickSearchProps) {
  const isPhone = useMediaQuery(PHONE);
  return (
    <Modal.Root
      opened={opened}
      onClose={onClose}
      size={640}
      yOffset={64}
      fullScreen={isPhone}
      // Without a fade out, opened again at once it still starts anew.
      transitionProps={{ exitDuration: 0 }}
    >
      <Modal.Overlay />
      <Modal.Content aria-label="Search">
        <QuickSearchContent onClose={onClose} {...others} />
      </Modal.Content>
    </Modal.Root>
  );
}

/** Starts anew each time the window is opened. */
function QuickSearchContent({
  onClose,
  onSearch,
  userId,
  page = null,
}: Omit<QuickSearchProps, "opened">) {
  const isPhone = useMediaQuery(PHONE);
  const [text, setText] = useState("");
  const [recent, setRecent] = useState(() => readRecentSearches(userId));
  const input = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  /** Enter was pressed before the search was done, e.g. by a scanner. */
  const isConfirmed = useRef(false);

  const links = () => [
    ...(body.current?.querySelectorAll<HTMLElement>("a, li button") ?? []),
  ];

  const { words, result, isCurrent, failed } = useSearch(text, onSearch);

  useEffect(() => {
    if (!isCurrent || !result || !isConfirmed.current) return;
    isConfirmed.current = false;
    const [best, ...others] = result.hits;
    // The user has not seen the results, so only what was surely meant.
    if (best && (others.length === 0 || isExactHit(best, text)))
      links()[0]?.click();
  }, [isCurrent, result, text]);

  function handleChange(next: string) {
    isConfirmed.current = false;
    setText(next);
  }

  /** The arrow keys move through the field and the entries below it. */
  function handleKeyDown(event: KeyboardEvent) {
    const entries = links();
    const index = entries.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") entries[index + 1]?.focus();
    else if (event.key === "ArrowUp" && index >= 0)
      (entries[index - 1] ?? input.current)?.focus();
    else if (
      event.key === "Enter" &&
      document.activeElement === input.current &&
      words.length > 0
    ) {
      if (event.nativeEvent.isComposing) return;
      if (isCurrent) entries[0]?.click();
      else isConfirmed.current = true;
    } else return;
    event.preventDefault();
  }

  function handleOpen(event: MouseEvent) {
    if (words.length > 0) rememberSearch(userId, text);
    // In a new tab: the user may want to open others, too.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    onClose();
  }

  function handleClear() {
    clearRecentSearches(userId);
    setRecent([]);
    input.current?.focus();
  }

  const advancedIcon = <IconAdjustmentsHorizontal size={16} aria-hidden />;

  return (
    <search onKeyDown={handleKeyDown}>
      {/* Text to search for, the way to the search page, and the button to close. */}
      <div className={classes.field}>
        <TextInput
          ref={input}
          flex={1}
          variant="unstyled"
          size="md"
          type="search"
          aria-label="Search"
          placeholder="Name, code, or any text"
          maxLength={MAX_SEARCH_LENGTH}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
          value={text}
          onChange={(event) => handleChange(event.currentTarget.value)}
          leftSection={<IconSearch size={18} aria-hidden />}
          rightSection={
            words.length > 0 && !isCurrent ? <Loader size="xs" /> : undefined
          }
        />
        {/* The form for an advanced search; takes the text along. */}
        <Button
          component={Link}
          href={advancedSearchHref(text)}
          prefetch={false}
          variant="default"
          // As high as the field.
          size="md"
          px={isPhone ? 12 : "sm"}
          fz="sm"
          flex="none"
          aria-label="Advanced search"
          title="Advanced search"
          leftSection={!isPhone && advancedIcon}
          onClick={handleOpen}
        >
          {/* On phones the field needs the space. */}
          {isPhone ? advancedIcon : "Advanced"}
        </Button>
        <CloseButton aria-label="Close search" onClick={onClose} />
      </div>
      <div ref={body} className={classes.body}>
        {words.length === 0 ? (
          <SearchStart
            recent={recent}
            onSelect={(search) => {
              handleChange(search);
              input.current?.focus();
            }}
            onClear={handleClear}
          />
        ) : (
          <SearchResults
            result={result}
            isCurrent={isCurrent}
            failed={failed}
            isShortened={hasTooManyWords(text)}
          >
            {result && result.hits.length > 0 && (
              <ul
                className={classes.list}
                aria-label="Results"
                data-outdated={!isCurrent || undefined}
              >
                {result.hits.map((hit, index) => (
                  <li key={`${hit.kind}:${hit.permId}`}>
                    <SearchHitLink
                      hit={hit}
                      words={words}
                      isNext={index === 0 && isCurrent}
                      onClick={handleOpen}
                    />
                  </li>
                ))}
              </ul>
            )}
            {/* The search page finds more: also types, any part of a word, and
                all pages. For several words, both look for the same. */}
            {isCurrent && !failed && (
              <SearchPageLink href={searchHref({ text })} onClick={handleOpen}>
                {result?.hits.length
                  ? "Show all results"
                  : words.length > 1
                    ? "Open the search page"
                    : "Search for any part of a word, also in types"}
              </SearchPageLink>
            )}
            {/* The same, only for what is in the open page. */}
            {isCurrent && !failed && page && isSearchPlace(page) && (
              <SearchPageLink
                href={searchInHref(page, text)}
                onClick={handleOpen}
              >
                Search only in this{" "}
                {ENTITY_KIND_LABELS[page.kind].toLowerCase()}
              </SearchPageLink>
            )}
          </SearchResults>
        )}
      </div>
    </search>
  );
}

interface SearchPageLinkProps {
  href: string;
  onClick: (event: MouseEvent) => void;
  children: React.ReactNode;
}

/** A way to the search page, below the results. */
function SearchPageLink({ href, onClick, children }: SearchPageLinkProps) {
  return (
    <UnstyledButton
      component={Link}
      href={href}
      prefetch={false}
      className={classes.hit}
      onClick={onClick}
    >
      <IconArrowRight
        size={18}
        stroke={1.5}
        className={classes.icon}
        aria-hidden
      />
      <Text size="sm" className={classes.text}>
        {children}
      </Text>
    </UnstyledButton>
  );
}

interface SearchStartProps {
  recent: string[];
  onSelect: (search: string) => void;
  onClear: () => void;
}

/** Before anything is searched: the recent searches, and how to search. */
function SearchStart({ recent, onSelect, onClear }: SearchStartProps) {
  return (
    <>
      {recent.length > 0 && (
        <>
          {/* Heading, and the button to forget the searches. */}
          <Group justify="space-between" px="sm">
            <Text size="xs" c="dimmed">
              Recent searches
            </Text>
            <Button size="compact-xs" variant="subtle" onClick={onClear}>
              Clear
            </Button>
          </Group>
          {/* Each one searches again. */}
          <ul className={classes.list} aria-label="Recent searches">
            {recent.map((search) => (
              <li key={search}>
                <UnstyledButton
                  className={classes.hit}
                  onClick={() => onSelect(search)}
                >
                  <IconHistory
                    size={18}
                    stroke={1.5}
                    className={classes.icon}
                    aria-hidden
                  />
                  <Text size="sm" className={classes.text} truncate>
                    {search}
                  </Text>
                </UnstyledButton>
              </li>
            ))}
          </ul>
        </>
      )}
      {/* Where the search looks, and how. */}
      <Text size="xs" c="dimmed" px="sm" py={6}>
        {SEARCHED_FIELDS} The start of a word is enough:{" "}
        <Kbd size="xs">spectro</Kbd> finds “spectrometer”. Every word has to
        match, in any order.
      </Text>
    </>
  );
}

interface SearchResultsProps {
  result: SearchResult | null;
  isCurrent: boolean;
  failed: boolean;
  /** Some words of the text are not searched. */
  isShortened: boolean;
  /** The list of results, and the way to all of them. */
  children: React.ReactNode;
}

/** The results with what there is to say about them. */
function SearchResults({
  result,
  isCurrent,
  failed,
  isShortened,
  children,
}: SearchResultsProps) {
  const count = result?.hits.length ?? 0;
  return (
    <>
      <div role="status">
        {!result && !isCurrent && (
          <Text size="sm" c="dimmed" px="sm" py={6}>
            Searching…
          </Text>
        )}
        {failed && (
          <Text size="sm" c="danger" px="sm" py={6}>
            The search failed. Change the text to try again.
          </Text>
        )}
        {isCurrent && result && count === 0 && (
          <Text size="sm" px="sm" py={6}>
            Nothing found.{" "}
            <Text span inherit c="dimmed">
              Every word has to match: try fewer words, or only the start of
              one.
            </Text>
          </Text>
        )}
        {isShortened && (
          <Text size="xs" c="warning" px="sm" py={6}>
            Only the first {MAX_WORDS} words are searched.
          </Text>
        )}
        {isCurrent && count > 0 && (
          <VisuallyHidden>{formatCount(count, "result")}</VisuallyHidden>
        )}
      </div>
      {children}
    </>
  );
}
