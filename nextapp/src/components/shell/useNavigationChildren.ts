import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
  LoadNavigationChildren,
  NavigationChildren,
  NavigationQuery,
} from "../../lib/navigation/model";

export type NavigationResult =
  | { status: "loading" }
  | { status: "error" }
  | ({ status: "ready" } & NavigationChildren);

function queryKey({ parent, sort, text, limit }: NavigationQuery): string {
  return JSON.stringify([parent?.kind, parent?.permId, sort, text, limit]);
}

/**
 * Loads what is on screen, each query once. What is on screen depends on the
 * results so far: the children of an open level are known only after it.
 *
 * @param build Turns the results into the tree and lists its queries. Keep it
 *   stable between renders.
 */
export function useNavigationChildren<
  Model extends { queries: NavigationQuery[] },
>(
  load: LoadNavigationChildren,
  build: (results: Record<string, NavigationResult>) => Model,
) {
  const [results, setResults] = useState<Record<string, NavigationResult>>({});
  const requested = useRef(new Set<string>());
  const model = useMemo(() => build(results), [build, results]);

  useEffect(() => {
    for (const query of model.queries) {
      const key = queryKey(query);
      if (requested.current.has(key)) continue;
      requested.current.add(key);
      load(query).then(
        (children) =>
          setResults((all) => ({
            ...all,
            [key]: { status: "ready", ...children },
          })),
        () => setResults((all) => ({ ...all, [key]: { status: "error" } })),
      );
    }
  }, [load, model]);

  const retry = useCallback((query: NavigationQuery) => {
    const key = queryKey(query);
    requested.current.delete(key);
    setResults((all) => ({ ...all, [key]: { status: "loading" } }));
  }, []);

  return { model, retry };
}

export function getNavigationResult(
  results: Record<string, NavigationResult>,
  query: NavigationQuery,
): NavigationResult {
  return results[queryKey(query)] ?? { status: "loading" };
}
