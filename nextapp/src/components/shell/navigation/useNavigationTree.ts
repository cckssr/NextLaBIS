import { useTree } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useCallback, useState } from "react";

import {
  navigationKey,
  type LoadNavigationChildren,
  type NavigationNode,
  type NavigationSection,
  type NavigationSort,
} from "@/lib/navigation/model";
import { buildNavigationTree, navigationValue } from "./buildNavigationTree";
import {
  useNavigationChildren,
  type NavigationResults,
} from "./useNavigationChildren";

const FILTER_DELAY = 200;

/** Opens the section and all parents, so that the last node is visible. */
function openedForPath(path: readonly NavigationNode[]) {
  const section = path[0]?.section;
  const parents = path
    .slice(0, -1)
    .map((_, i) => navigationValue(path.slice(0, i + 1)));
  return Object.fromEntries(
    [...(section ? [sectionValue(section)] : []), ...parents].map((value) => [
      value,
      true,
    ]),
  );
}

/** Key of a section among the open levels. */
function sectionValue(section: NavigationSection | "RECENT") {
  return `#${section}`;
}

/**
 * What was opened, closed or made longer, by `navigationValue`. Sections are
 * open unless they were closed.
 */
interface LevelsState {
  expanded: Record<string, boolean>;
  shown: Record<string, number | undefined>;
}

const UNCHANGED: LevelsState = { expanded: {}, shown: {} };

export interface NavigationTreeOptions {
  loadChildren: LoadNavigationChildren;
  /** Keep the sort order and both paths stable between renders. */
  sort: NavigationSort;
  rootPath: NavigationNode[];
  currentPath: readonly NavigationNode[];
  /** Filter at the start. */
  defaultFilter?: string;
  /** Levels and sections opened or closed at the start, by their value. */
  defaultExpanded?: Record<string, boolean>;
}

/** State of a navigation tree: filter, open levels and their lengths. */
export function useNavigationTree({
  loadChildren,
  sort,
  rootPath,
  currentPath,
  defaultFilter = "",
  defaultExpanded,
}: NavigationTreeOptions) {
  const [filter, setFilterValue] = useState(defaultFilter);
  const [delayedFilter] = useDebouncedValue(filter, FILTER_DELAY);
  // Clearing the filter needs no pause.
  const text = filter.trim() && delayedFilter.trim();

  // The tree looks as before when the filter is cleared.
  const [allLevels, setAllLevels] = useState<LevelsState>(() => ({
    ...UNCHANGED,
    expanded: { ...defaultExpanded, ...openedForPath(currentPath) },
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
      expanded: { ...allLevels.expanded, ...openedForPath(currentPath) },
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

  // Sections are not levels: closing them would leave nothing to see.
  const opened = Object.keys(allLevels.expanded).filter(
    (value) => allLevels.expanded[value] && !value.startsWith("#"),
  );
  const pathLevels = openedForPath(currentPath);
  const canCloseAll = !text && opened.some((value) => !pathLevels[value]);
  function closeAll() {
    const sections = Object.entries(allLevels.expanded).filter(([value]) =>
      value.startsWith("#"),
    );
    setAllLevels({
      ...UNCHANGED,
      expanded: { ...Object.fromEntries(sections), ...pathLevels },
    });
  }

  const current = currentPath.at(-1);
  const currentKey = current && navigationKey(current);
  const tree = useTree({
    expandedState: model.expanded,
    onNodeExpand: (value) => setOpen(value, true),
    onNodeCollapse: (value) => {
      setOpen(value, false);
      // A level that was made longer is short again when it is reopened.
      setLength(value, undefined);
    },
    selectedState: [...model.rows].flatMap(([value, row]) =>
      row.type === "entity" && navigationKey(row.node) === currentKey
        ? [value]
        : [],
    ),
  });

  const isSectionOpen = (section: NavigationSection | "RECENT") =>
    expanded[sectionValue(section)] ?? true;
  const setSectionOpen = (
    section: NavigationSection | "RECENT",
    open: boolean,
  ) => setOpen(sectionValue(section), open);

  return {
    model,
    tree,
    currentKey,
    filter,
    setFilter,
    text,
    setLength,
    retry,
    isSectionOpen,
    setSectionOpen,
    /** Not while filtering, which opens levels by itself. */
    canCloseAll,
    /** Closes all levels except those above the current page. */
    closeAll,
    /** Without what the filter opened. */
    expanded: allLevels.expanded,
  };
}

export type NavigationTreeController = ReturnType<typeof useNavigationTree>;
