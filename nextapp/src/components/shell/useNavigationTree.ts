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

/** What was changed by hand, by `navigationValue`. */
interface LevelsState {
  expanded: Record<string, boolean>;
  shown: Record<string, number | undefined>;
}

const UNCHANGED: LevelsState = { expanded: {}, shown: {} };

export interface NavigationTreeOptions {
  loadChildren: LoadNavigationChildren;
  sort: NavigationSort;
  /** Keep both paths stable between renders. */
  rootPath: NavigationNode[];
  currentPath: readonly NavigationNode[];
  /** Filter at the start. */
  defaultFilter?: string;
}

/** State of a navigation tree: filter, open levels and their lengths. */
export function useNavigationTree({
  loadChildren,
  sort,
  rootPath,
  currentPath,
  defaultFilter = "",
}: NavigationTreeOptions) {
  const [filter, setFilterValue] = useState(defaultFilter);
  const [delayedFilter] = useDebouncedValue(filter, FILTER_DELAY);
  // Clearing the filter needs no pause.
  const text = filter.trim() && delayedFilter.trim();

  // The tree looks as before when the filter is cleared.
  const [allLevels, setAllLevels] = useState<LevelsState>(() => ({
    ...UNCHANGED,
    expanded: parentValues(currentPath),
  }));
  const [foundLevels, setFoundLevels] = useState(UNCHANGED);
  const { expanded, shown } = text ? foundLevels : allLevels;
  const setLevels = text ? setFoundLevels : setAllLevels;

  // Another page was opened.
  const currentValue = navigationValue(currentPath);
  const [openedValue, setOpenedValue] = useState(currentValue);
  if (openedValue !== currentValue) {
    setOpenedValue(currentValue);
    setAllLevels({
      ...allLevels,
      expanded: { ...allLevels.expanded, ...parentValues(currentPath) },
    });
  }

  const build = useCallback(
    (results: NavigationResults) =>
      buildNavigationTree({
        results,
        sort,
        rootPath,
        text,
        expanded,
        shown,
        currentPath,
      }),
    [sort, rootPath, text, expanded, shown, currentPath],
  );
  const { model, retry } = useNavigationChildren(loadChildren, build);

  /** `undefined`: the usual length. */
  function setLength(level: string, length: number | undefined) {
    setLevels((all) => ({ ...all, shown: { ...all.shown, [level]: length } }));
  }

  function setOpen(value: string, open: boolean) {
    setLevels((all) => ({
      ...all,
      expanded: { ...all.expanded, [value]: open },
    }));
  }

  function setFilter(value: string) {
    setFilterValue(value);
    setFoundLevels(UNCHANGED);
  }

  const currentId = currentPath.at(-1)?.permId;
  const tree = useTree({
    expandedState: model.expanded,
    onNodeExpand: (value) => setOpen(value, true),
    onNodeCollapse: (value) => {
      setOpen(value, false);
      // A level that was made longer is short again when it is reopened.
      setLength(value, undefined);
    },
    selectedState: [...model.rows].flatMap(([value, row]) =>
      row.type === "entity" && row.node.permId === currentId ? [value] : [],
    ),
  });

  return { model, tree, currentId, filter, setFilter, text, setLength, retry };
}

export type NavigationTreeController = ReturnType<typeof useNavigationTree>;
