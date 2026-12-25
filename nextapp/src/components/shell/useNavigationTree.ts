import { useTree } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useCallback, useState } from "react";

import type {
  LoadNavigationChildren,
  NavigationNode,
  NavigationSort,
} from "../../lib/navigation/model";
import { buildNavigationTree, navigationValue } from "./buildNavigationTree";
import {
  useNavigationChildren,
  type NavigationResults,
} from "./useNavigationChildren";

const FILTER_DELAY = 200;

/** Values of all parents on the path, so that its last node is visible. */
function parentValues(path: readonly NavigationNode[]) {
  return Object.fromEntries(
    path
      .slice(0, -1)
      .map((_, i) => [navigationValue(path.slice(0, i + 1)), true]),
  );
}

export interface NavigationTreeOptions {
  loadChildren: LoadNavigationChildren;
  sort: NavigationSort;
  /** Keep both paths stable between renders. */
  rootPath: NavigationNode[];
  currentPath: readonly NavigationNode[];
  /** Filters at the start, by level (`navigationValue`). */
  defaultFilters?: Record<string, string>;
}

const NO_FILTERS = {};

/** State of a navigation tree: open levels, their filters and lengths. */
export function useNavigationTree({
  loadChildren,
  sort,
  rootPath,
  currentPath,
  defaultFilters = NO_FILTERS,
}: NavigationTreeOptions) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    parentValues(currentPath),
  );
  const [shown, setShown] = useState<Record<string, number | undefined>>({});
  const [filters, setFilters] =
    useState<Record<string, string>>(defaultFilters);
  const [texts] = useDebouncedValue(filters, FILTER_DELAY);

  // Another page was opened.
  const currentValue = navigationValue(currentPath);
  const [openedValue, setOpenedValue] = useState(currentValue);
  if (openedValue !== currentValue) {
    setOpenedValue(currentValue);
    setExpanded({ ...expanded, ...parentValues(currentPath) });
  }

  const build = useCallback(
    (results: NavigationResults) =>
      buildNavigationTree({
        results,
        sort,
        rootPath,
        expanded,
        shown,
        filters,
        texts,
        currentPath,
      }),
    [sort, rootPath, expanded, shown, filters, texts, currentPath],
  );
  const { model, retry } = useNavigationChildren(loadChildren, build);

  const currentId = currentPath.at(-1)?.permId;
  const tree = useTree({
    expandedState: expanded,
    // The tree reports only the nodes it shows; remember the others.
    onExpandedStateChange: (next) =>
      setExpanded((all) =>
        Object.entries(next).some(([key, open]) => open !== (all[key] ?? false))
          ? { ...all, ...next }
          : all,
      ),
    // A level that was made longer is short again when it is reopened.
    onNodeCollapse: (value) => setLength(value, undefined),
    selectedState: [...model.rows].flatMap(([value, row]) =>
      row.type === "entity" && row.node.permId === currentId ? [value] : [],
    ),
  });

  /** `undefined`: the usual length. */
  function setLength(level: string, length: number | undefined) {
    setShown((all) => ({ ...all, [level]: length }));
  }

  function setFilter(level: string, text: string) {
    setFilters((all) => ({ ...all, [level]: text }));
    setLength(level, undefined);
  }

  return { model, tree, currentId, filters, setFilter, setLength, retry };
}

export type NavigationTreeController = ReturnType<typeof useNavigationTree>;
