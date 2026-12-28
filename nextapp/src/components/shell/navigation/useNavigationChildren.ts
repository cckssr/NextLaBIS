import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { onNavigationChange } from "@/lib/navigation/navigationChange";
import type {
  LoadNavigationChildren,
  NavigationChildren,
  NavigationQuery,
} from "@/lib/navigation/model";

type StoredResult =
  ({ status: "ready" } & NavigationChildren) | { status: "error" };

/** Results by query, and the last ready one of each level by its parent. */
export type NavigationResults = Record<string, StoredResult | undefined>;

export type NavigationResult =
  | { status: "loading" }
  | { status: "error" }
  /** `isStale`: of an earlier query, until the current one is answered. */
  | ({ status: "ready"; isStale: boolean } & NavigationChildren);

/** With and without a filter, a level has little in common. */
function levelKey({ parent, text }: NavigationQuery): string {
  return JSON.stringify([parent?.kind, parent?.permId, text !== ""]);
}

function queryKey(query: NavigationQuery): string {
  const { sort, text, limit } = query;
  return JSON.stringify([levelKey(query), sort, text, limit]);
}

export function getNavigationResult(
  results: NavigationResults,
  query: NavigationQuery,
): NavigationResult {
  const result = results[queryKey(query)];
  if (result?.status === "error") return result;
  if (result) return { ...result, isStale: false };
  const last = results[levelKey(query)];
  return last?.status === "ready"
    ? { ...last, isStale: true }
    : { status: "loading" };
}

/**
 * Loads what is on screen, each query once, and again after a change of the
 * entities (`announceNavigationChange`). What is on screen depends on the
 * results so far: the children of an open level are known only after it.
 *
 * @param build Turns the results into the tree and lists its queries. Keep it
 *   stable between renders.
 */
export function useNavigationChildren<
  Model extends { queries: NavigationQuery[] },
>(load: LoadNavigationChildren, build: (results: NavigationResults) => Model) {
  const [results, setResults] = useState<NavigationResults>({});
  const requested = useRef(new Set<string>());
  const model = useMemo(() => build(results), [build, results]);

  useEffect(() => {
    for (const query of model.queries) {
      const key = queryKey(query);
      if (requested.current.has(key)) continue;
      requested.current.add(key);
      load(query).then(
        (children) => {
          const result = { status: "ready" as const, ...children };
          setResults((all) => ({
            ...all,
            [key]: result,
            [levelKey(query)]: result,
          }));
        },
        () => setResults((all) => ({ ...all, [key]: { status: "error" } })),
      );
    }
  }, [load, model]);

  // Shows the old levels until the new ones are there.
  useEffect(
    () =>
      onNavigationChange(() => {
        const answered = requested.current;
        requested.current = new Set();
        setResults((all) =>
          Object.fromEntries(
            Object.entries(all).filter(([key]) => !answered.has(key)),
          ),
        );
      }),
    [],
  );

  const retry = useCallback((query: NavigationQuery) => {
    const key = queryKey(query);
    requested.current.delete(key);
    setResults((all) => ({ ...all, [key]: undefined }));
  }, []);

  return { model, retry };
}
