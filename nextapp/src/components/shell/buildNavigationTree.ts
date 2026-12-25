import type { TreeNodeData } from "@mantine/core";

import type {
  NavigationNode,
  NavigationQuery,
  NavigationSort,
} from "../../lib/navigation/model";
import { navigationLabel } from "../../lib/navigation/model";
import {
  getNavigationResult,
  type NavigationResult,
} from "./useNavigationChildren";

/** Longer lists show only the first ones and a link to the full list. */
const PREVIEW_SIZE = 10;
/** Up to here the link would take as much space as the remaining entries. */
const PREVIEW_LIMIT = 12;
export const LIST_PAGE_SIZE = 50;

export type NavigationRow =
  | { type: "entity"; node: NavigationNode }
  /** Opens the full list of the last node in `path`. */
  | { type: "showAll"; path: NavigationNode[]; total: number }
  | { type: "loadMore"; remaining: number }
  | { type: "error"; query: NavigationQuery }
  | { type: "empty"; text: string }
  | { type: "loading" };

export interface NavigationTreeState {
  results: Record<string, NavigationResult>;
  expanded: Record<string, boolean>;
  sort: NavigationSort;
  /** From the space down to the node whose full list is shown; else empty. */
  listPath: NavigationNode[];
  /** Filter and length of the full list. */
  text: string;
  limit: number;
  /** From the space down to the current page. */
  currentPath: readonly NavigationNode[];
}

export interface NavigationTreeModel {
  data: TreeNodeData[];
  /** What to show for each `value` in `data`. */
  rows: Map<string, NavigationRow>;
  /** Everything that has to be loaded for this. */
  queries: NavigationQuery[];
}

/**
 * Identifies a node by its position, because an object with two parents
 * appears twice.
 */
export function navigationValue(path: readonly NavigationNode[]): string {
  return path.map(({ kind, permId }) => `${kind}:${permId}`).join(">");
}

export function buildNavigationTree({
  results,
  expanded,
  sort,
  listPath,
  text,
  limit,
  currentPath,
}: NavigationTreeState): NavigationTreeModel {
  const rows: NavigationTreeModel["rows"] = new Map();
  const queries: NavigationQuery[] = [];

  function addRow(value: string, row: NavigationRow, label: string) {
    rows.set(value, row);
    return { value, label };
  }

  /** The current page, if it is below `path` but not among `nodes`. */
  function missingCurrentNode(
    path: NavigationNode[],
    nodes: NavigationNode[],
  ): NavigationNode[] {
    if (currentPath.length <= path.length) return [];
    const onPath = path.every(
      ({ permId }, index) => permId === currentPath[index].permId,
    );
    const current = currentPath[path.length];
    return onPath && !nodes.some(({ permId }) => permId === current.permId)
      ? [current]
      : [];
  }

  function buildLevel(path: NavigationNode[], isList: boolean): TreeNodeData[] {
    const prefix = navigationValue(path);
    const query: NavigationQuery = {
      parent: path.at(-1) ?? null,
      sort,
      text: isList ? text : "",
      limit: isList ? limit : PREVIEW_LIMIT,
    };
    queries.push(query);

    let result = getNavigationResult(results, query);
    const isLoading = result.status === "loading";
    // While more entries load, keep the ones that are there.
    if (isLoading && isList && limit > LIST_PAGE_SIZE) {
      const previous = { ...query, limit: limit - LIST_PAGE_SIZE };
      result = getNavigationResult(results, previous);
    }
    if (result.status === "loading") {
      return [addRow(`${prefix}#loading`, { type: "loading" }, "Loading")];
    }
    if (result.status === "error") {
      return [addRow(`${prefix}#error`, { type: "error", query }, "Error")];
    }

    const { total } = result;
    const isShortened = !isList && path.length > 0 && total > PREVIEW_LIMIT;
    const listed = isShortened
      ? result.nodes.slice(0, PREVIEW_SIZE)
      : result.nodes;
    const nodes =
      isShortened || (isList && query.text === "" && total > listed.length)
        ? [...listed, ...missingCurrentNode(path, listed)]
        : listed;

    const level = nodes.map((node): TreeNodeData => {
      const childPath = [...path, node];
      const value = navigationValue(childPath);
      const hasChildren = node.hasChildren !== false;
      return {
        ...addRow(value, { type: "entity", node }, navigationLabel(node)),
        hasChildren,
        children:
          hasChildren && expanded[value]
            ? buildLevel(childPath, false)
            : undefined,
      };
    });

    if (total === 0) {
      const empty = query.text === "" ? "Empty" : "Nothing found";
      level.push(addRow(`${prefix}#empty`, { type: "empty", text: empty }, ""));
    } else if (isShortened) {
      level.push(
        addRow(`${prefix}#all`, { type: "showAll", path, total }, "Show all"),
      );
    } else if (isLoading) {
      level.push(addRow(`${prefix}#loading`, { type: "loading" }, "Loading"));
    } else if (isList && total > listed.length) {
      const remaining = total - listed.length;
      level.push(
        addRow(`${prefix}#more`, { type: "loadMore", remaining }, "Load more"),
      );
    }
    return level;
  }

  const data = buildLevel(listPath, listPath.length > 0);
  return { data, rows, queries };
}
