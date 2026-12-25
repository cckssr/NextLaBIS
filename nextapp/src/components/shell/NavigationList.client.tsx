"use client";

import { Stack, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";

import {
  navigationLabel,
  type LoadNavigationChildren,
  type NavigationNode,
  type NavigationSort,
} from "../../lib/navigation/model";
import { navigationValue } from "./buildNavigationTree";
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
}

/**
 * All children of one node, with codes and dates. Give it a `key` that
 * changes with the node.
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
}: NavigationListProps) {
  const level = navigationValue(path);
  const label = navigationLabel(path[path.length - 1]);
  const controller = useNavigationTree({
    loadChildren,
    sort,
    rootPath: path,
    currentPath,
    defaultFilters: { [level]: defaultFilter },
  });

  return (
    <Stack gap="xs">
      <TextInput
        type="search"
        size="xs"
        aria-label={`Filter ${label}`}
        placeholder="Filter by name or code"
        leftSection={<IconSearch size={14} aria-hidden />}
        value={controller.filters[level] ?? ""}
        onChange={(event) =>
          controller.setFilter(level, event.currentTarget.value)
        }
        data-autofocus
      />
      <NavigationSortControl value={sort} onChange={onSortChange} />
      <NavigationRows
        controller={controller}
        aria-label={label}
        detailsDate={sort === "created" ? "created" : "changed"}
        onShowAll={onShowAll}
        onOpenPage={onOpenPage}
      />
    </Stack>
  );
}
