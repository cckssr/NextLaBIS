"use client";

import { ScrollArea, Stack } from "@mantine/core";
import { useRef } from "react";

import {
  navigationLabel,
  type LoadNavigationChildren,
  type NavigationNode,
  type NavigationSort,
} from "@/lib/navigation/model";
import { NavigationFilter } from "./NavigationFilter.client";
import classes from "./NavigationList.module.css";
import { NavigationRows } from "./NavigationRows.client";
import { NavigationSortControl } from "./NavigationSortControl.client";
import { useNavigationTree } from "./useNavigationTree";

export interface NavigationListProps {
  /** Loads one level. Keep the function stable between renders. */
  loadChildren: LoadNavigationChildren;
  /** From the space down to the node whose children are listed. */
  path: NavigationNode[];
  currentPath: readonly NavigationNode[];
  sort: NavigationSort;
  onSortChange: (sort: NavigationSort) => void;
  /** Filter at the start. */
  defaultFilter?: string;
  /** Opens a long level inside the list as a list of its own. */
  onShowAll: (path: NavigationNode[], filter: string) => void;
  /** Called when the page of an entity is opened. */
  onOpenPage?: () => void;
  /** As in `NavigationRows`. */
  currentIsOwner?: boolean;
}

/**
 * All children of one node, with codes and dates. Fills the height of its
 * parent; only the entries scroll. Give it a `key` that changes with the node.
 *
 * Client Component: filter and open levels are state.
 */
export function NavigationList({
  loadChildren,
  path,
  currentPath,
  sort,
  onSortChange,
  defaultFilter = "",
  onShowAll,
  onOpenPage,
  currentIsOwner,
}: NavigationListProps) {
  const label = navigationLabel(path[path.length - 1]);
  const controller = useNavigationTree({
    loadChildren,
    sort,
    rootPath: path,
    currentPath,
    defaultFilter,
  });

  const viewport = useRef<HTMLDivElement>(null);

  return (
    <Stack gap="xs" h="100%">
      {/* Above the scrolling part, so always in view. */}
      <NavigationFilter
        aria-label={`Filter ${label}`}
        value={controller.filter}
        onChange={controller.setFilter}
        entriesRef={viewport}
        data-autofocus
      />
      <NavigationSortControl value={sort} onChange={onSortChange} />
      {/* Entries of the level. */}
      <ScrollArea
        className={classes.entries}
        viewportRef={viewport}
        offsetScrollbars="present"
      >
        <NavigationRows
          controller={controller}
          aria-label={label}
          detailsDate={sort.by === "created" ? "created" : "changed"}
          onShowAll={onShowAll}
          onOpenPage={onOpenPage}
          currentIsOwner={currentIsOwner}
        />
      </ScrollArea>
    </Stack>
  );
}
