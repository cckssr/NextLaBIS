import type { TreeNodeData } from "@mantine/core";

import {
  navigationKey,
  navigationLabel,
  type NavigationNode,
  type NavigationQuery,
  type NavigationSort,
} from "@/lib/navigation/model";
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
  | {
      type: "more";
      level: string;
      path: NavigationNode[];
      /** Filter of the level. */
      text: string;
      /** Number of entries that "Show more" adds. */
      step: number;
      /** Length of the level after that. */
      nextShown: number;
      total: number;
      /** Not if "Show more" already shows the rest. */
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
  /** Leaves the matches and their parents, which are open then. */
  text: string;
  /** Nodes that were opened or closed, by their value. */
  expanded: Record<string, boolean>;
  /** Number of entries of levels that were made longer. */
  shown: Record<string, number | undefined>;
  /** From the space down to the current page. */
  currentPath: readonly NavigationNode[];
}

export interface NavigationTreeModel {
  data: TreeNodeData[];
  /** What to show for each `value` in `data`. */
  rows: Map<string, NavigationRow>;
  /** Whether each entity in `data` is open. */
  expanded: Record<string, boolean>;
  /** Everything that has to be loaded for this. */
  queries: NavigationQuery[];
}

/**
 * Identifies a node, and the level of its children, by the position: an
 * object with two parents appears twice.
 */
export function navigationValue(path: readonly NavigationNode[]): string {
  return path.map(navigationKey).join(">");
}

export function buildNavigationTree({
  results,
  sort,
  rootPath,
  text: filterText,
  expanded: expandedByUser,
  shown: shownByLevel,
  currentPath,
}: NavigationTreeState): NavigationTreeModel {
  const rows: NavigationTreeModel["rows"] = new Map();
  const expanded: NavigationTreeModel["expanded"] = {};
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
      navigationValue(path) ===
        navigationValue(currentPath.slice(0, path.length));
    return isBelow &&
      !nodes.some((node) => navigationKey(node) === navigationKey(current))
      ? [current]
      : [];
  }

  function buildLevel(path: NavigationNode[], text: string): TreeNodeData[] {
    const isRoot = path.length === rootPath.length;
    const level = navigationValue(path);
    const page = isRoot ? LIST_PAGE : TREE_PAGE;
    const shown = shownByLevel[level] ?? page.first;
    const query: NavigationQuery = {
      parent: path.at(-1) ?? null,
      sort,
      text,
      limit: shown + SLACK,
    };
    queries.push(query);
    const result = getNavigationResult(results, query);

    if (result.status === "loading") {
      return [addRow(`${level}#loading`, { type: "loading" }, "Loading")];
    }
    if (result.status === "error") {
      return [addRow(`${level}#error`, { type: "error", query }, "Error")];
    }

    const { total } = result;
    const hasMore = total > shown + SLACK;
    const listed = result.nodes.slice(0, hasMore ? shown : undefined);
    const nodes =
      total > listed.length && !text
        ? [...listed, ...missingCurrentNode(path, listed)]
        : listed;

    const entries = nodes.map((node): TreeNodeData => {
      const childPath = [...path, node];
      const value = navigationValue(childPath);
      const hasChildren = node.hasChildren !== false;
      const hasMatches = node.hasMatchesBelow ?? false;
      const isOpen = hasChildren && (expandedByUser[value] ?? hasMatches);
      expanded[value] = isOpen;
      return {
        ...addRow(value, { type: "entity", node }, navigationLabel(node)),
        hasChildren,
        // A match without matches below it opens with all its children.
        children: isOpen
          ? buildLevel(childPath, hasMatches ? text : "")
          : undefined,
      };
    });

    const end: TreeNodeData[] = [];
    if (result.isStale) {
      end.push(addRow(`${level}#loading`, { type: "loading" }, "Loading"));
    } else if (total === 0) {
      const label = text ? "Nothing found" : "Empty";
      end.push(addRow(`${level}#empty`, { type: "empty", text: label }, label));
    } else if (hasMore) {
      // The current page may be shown already.
      const remaining = total - nodes.length;
      const step = Math.min(page.step, remaining);
      const nextShown = shown + page.step;
      const canShowAll = !isRoot && step < remaining;
      end.push(
        addRow(
          `${level}#more`,
          {
            type: "more",
            level,
            path,
            text,
            step,
            nextShown,
            total,
            canShowAll,
          },
          "Show more",
        ),
      );
    }
    return [...entries, ...end];
  }

  const data = buildLevel(rootPath, filterText);
  return { data, rows, expanded, queries };
}
