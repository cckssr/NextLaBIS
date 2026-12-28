import { useDebouncedCallback } from "@mantine/hooks";
import { useEffect, useEffectEvent, useState } from "react";

import {
  firstPageOf,
  type EntityListId,
  type EntityListQuery,
  type EntityTableRow,
  type ListPage,
  type LoadEntityList,
} from "@/lib/entities/entityList";

/** Pause in typing after which the search starts. */
const SEARCH_DELAY_MS = 250;

type View = Pick<EntityListQuery, "text" | "sort" | "page">;

/**
 * Pages of a list that the server searches and sorts. The first page is there
 * from the start; everything else is loaded when the user asks for it.
 */
export function useEntityList(
  list: EntityListId,
  firstPage: ListPage<EntityTableRow>,
  onLoad: LoadEntityList,
) {
  const [searchText, setSearchText] = useState("");
  /** `null` for what `firstPage` holds. */
  const [view, setView] = useState<View | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    view: View;
    data?: ListPage<EntityTableRow>;
    /** Why it could not be loaded. */
    error?: string;
  } | null>(null);

  const { text, sort, page } = view ?? firstPageOf(list);
  const change = (changes: Partial<View>) => {
    const next = { text, sort, page: 1, ...changes };
    const isFirst = !next.text && !next.sort && next.page === 1;
    setView(isFirst ? null : next);
  };
  const search = useDebouncedCallback(
    (value: string) => change({ text: value.trim() }),
    SEARCH_DELAY_MS,
  );

  const load = useEffectEvent((next: View) => onLoad({ ...list, ...next }));
  useEffect(() => {
    if (!view) return;
    let outdated = false;
    load(view).then(
      (data) => {
        if (!outdated) setResult({ view, data });
      },
      (error: Error) => {
        if (!outdated) setResult({ view, error: error.message });
      },
    );
    return () => {
      outdated = true;
    };
    // A new first page means that the list has changed.
  }, [view, attempt, firstPage]);

  const pending = view !== null && result?.view !== view;
  return {
    /** The rows before, while others are loading. */
    ...((view && result?.data) || firstPage),
    /** The user asked for other rows than these. */
    pending,
    error: view && !pending ? result?.error : undefined,
    retry: () => {
      setResult(null);
      setAttempt((count) => count + 1);
    },
    searchText,
    onSearch: (value: string) => {
      setSearchText(value);
      search(value);
    },
    sort,
    onSort: (next: View["sort"]) => change({ sort: next }),
    page,
    onPage: (next: number) => change({ page: next }),
  };
}
