import type { TreeNodeData } from "@mantine/core";

import {
  navigationLabel,
  type NavigationNode,
  type NavigationQuery,
  type NavigationSort,
} from "../../lib/navigation/model";
import {
  getNavigationResult,
  type NavigationResults,
} from "./useNavigationChildren";

/** Entries of a level at the start, and how many "Show more" adds. */
const TREE_PAGE = { first: 10, step: 20 };
const LIST_PAGE = { first: 50, step: 50 };
/** So few remaining entries are shown instead of a button for them. */
const SLACK = 2;

export type NavigationRow =
  | { type: "entity"; node: NavigationNode }
  /** Filter of the level `level`. */
  | { type: "filter"; level: string; label: string }
  | {
      type: "more";
      level: string;
      path: NavigationNode[];
      /** Number of entries that "Show more" adds. */
      step: number;
      /** Length of the level after that. */
      nextShown: number;
      total: number;
      /** Whether the whole level can open as a list of its own. */
      canShowAll: boolean;
    }
  | { type: "error"; query: NavigationQuery }
  | { type: "empty"; text: string }
  | { type: "loading" };

export interface NavigationTreeState {
  results: NavigationResults;
  sort: NavigationSort;
  /**
   * From the space down to the node whose children are the first level; empty
   * for the spaces.
   */
  rootPath: NavigationNode[];
  /** Open nodes, by their value. */
  expanded: Record<string, boolean>;
  /** Number of entries of levels that were made longer. */
  shown: Record<string, number | undefined>;
  /** Filter of each level as typed, and as loaded after a short pause. */
  filters: Record<string, string>;
  texts: Record<string, string>;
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
 * Identifies a node, and the level of its children, by the position: an
 * object with two parents appears twice.
 */
export function navigationValue(path: readonly NavigationNode[]): string {
  return path.map(({ kind, permId }) => `${kind}:${permId}`).join(">");
}

export function buildNavigationTree({
  results,
  sort,
  rootPath,
  expanded,
  shown: shownByLevel,
  filters,
  texts,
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
    const current = currentPath[path.length];
    const isBelow =
      current !== undefined &&
      path.every(({ permId }, i) => permId === currentPath[i].permId);
    return isBelow && !nodes.some(({ permId }) => permId === current.permId)
      ? [current]
      : [];
  }

  function buildLevel(path: NavigationNode[]): TreeNodeData[] {
    const isRoot = path.length === rootPath.length;
    const level = navigationValue(path);
    const page = isRoot ? LIST_PAGE : TREE_PAGE;
    const shown = shownByLevel[level] ?? page.first;
    const isFiltered = (filters[level] ?? "").trim() !== "";
    const query: NavigationQuery = {
      parent: path.at(-1) ?? null,
      sort,
      text: isFiltered ? (texts[level] ?? "") : "",
      limit: shown + SLACK,
    };
    queries.push(query);
    const result = getNavigationResult(results, query);

    // Stays while a filter is set, however few entries it leaves.
    const isLong =
      isFiltered ||
      (result.status === "ready" && result.total > page.first + SLACK);
    const parent = path.at(-1);
    const filterRow =
      parent && !isRoot && isLong
        ? [
            addRow(
              `${level}#filter`,
              { type: "filter", level, label: navigationLabel(parent) },
              "Filter",
            ),
          ]
        : [];

    if (result.status === "loading") {
      return [
        ...filterRow,
        addRow(`${level}#loading`, { type: "loading" }, "Loading"),
      ];
    }
    if (result.status === "error") {
      return [
        ...filterRow,
        addRow(`${level}#error`, { type: "error", query }, "Error"),
      ];
    }

    const { total } = result;
    const hasMore = total > shown + SLACK;
    const listed = result.nodes.slice(0, hasMore ? shown : undefined);
    const nodes =
      total > listed.length && !isFiltered
        ? [...listed, ...missingCurrentNode(path, listed)]
        : listed;

    const entries = nodes.map((node): TreeNodeData => {
      const childPath = [...path, node];
      const value = navigationValue(childPath);
      const hasChildren = node.hasChildren !== false;
      return {
        ...addRow(value, { type: "entity", node }, navigationLabel(node)),
        hasChildren,
        children:
          hasChildren && expanded[value] ? buildLevel(childPath) : undefined,
      };
    });

    const end: TreeNodeData[] = [];
    if (result.isStale) {
      end.push(addRow(`${level}#loading`, { type: "loading" }, "Loading"));
    } else if (total === 0) {
      const text = isFiltered ? "Nothing found" : "Empty";
      end.push(addRow(`${level}#empty`, { type: "empty", text }, text));
    } else if (hasMore) {
      const step = Math.min(page.step, total - shown);
      const nextShown = shown + page.step;
      const canShowAll = !isRoot;
      end.push(
        addRow(
          `${level}#more`,
          { type: "more", level, path, step, nextShown, total, canShowAll },
          "Show more",
        ),
      );
    }
    return [...filterRow, ...entries, ...end];
  }

  const data = buildLevel(rootPath);
  return { data, rows, queries };
}
