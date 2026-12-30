import { useDebouncedValue } from "@mantine/hooks";
import { useEffect, useEffectEvent, useState } from "react";

import type { SearchEntities, SearchResult } from "@/lib/search/model";
import { parseSearchWords } from "@/lib/search/searchWords";

/** Pause in typing after which the search starts. */
const SEARCH_DELAY_MS = 250;

export interface SearchState {
  /** The words of the text; none if it is too short to search for. */
  words: string[];
  /** Of the last text that was searched, `null` before and if it failed. */
  result: SearchResult | null;
  /** `result` belongs to the current text. */
  isCurrent: boolean;
  failed: boolean;
}

/**
 * Searches while the user types. The server searches, because the browser never
 * has all entities.
 */
export function useSearch(text: string, onSearch: SearchEntities): SearchState {
  const query = text.trim();
  const words = parseSearchWords(query);
  const canSearch = words.length > 0;
  const [searched] = useDebouncedValue(query, SEARCH_DELAY_MS);
  const [state, setState] = useState<{
    query: string;
    result: SearchResult | null;
  } | null>(null);

  const search = useEffectEvent(onSearch);
  useEffect(() => {
    if (parseSearchWords(searched).length === 0) return;
    // The answer to an earlier text can come after that to a later one.
    let isLatest = true;
    const finishLatest = (result: SearchResult | null) => {
      if (isLatest) setState({ query: searched, result });
    };
    search(searched).then(finishLatest, () => finishLatest(null));
    return () => {
      isLatest = false;
    };
  }, [searched]);

  const isCurrent = canSearch && state?.query === query;
  return {
    words,
    result: canSearch ? (state?.result ?? null) : null,
    isCurrent,
    failed: isCurrent && state.result === null,
  };
}
