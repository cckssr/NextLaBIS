import {
  navigationLabel,
  type NavigationChildren,
  type NavigationNode,
  type NavigationQuery,
  type NavigationSort,
} from "./model";

// Numbers in numeric order: "TK 9" before "TK 16".
const collator = new Intl.Collator("en", { numeric: true });

function byLabel(a: NavigationNode, b: NavigationNode): number {
  return collator.compare(navigationLabel(a), navigationLabel(b));
}

const COMPARE_ASCENDING: Record<NavigationSort["by"], typeof byLabel> = {
  name: byLabel,
  changed: (a, b) =>
    a.modificationDate.getTime() - b.modificationDate.getTime(),
  created: (a, b) =>
    a.registrationDate.getTime() - b.registrationDate.getTime(),
};

/** Entries with the same date are from A to Z in both directions. */
function compareBy({ by, direction }: NavigationSort): typeof byLabel {
  const compare = COMPARE_ASCENDING[by];
  const sign = direction === "asc" ? 1 : -1;
  return (a, b) => sign * compare(a, b) || byLabel(a, b);
}

const NO_CHILDREN = () => [];

/**
 * The part of all children that a query asks for. Collections come before
 * the objects next to them in every order.
 *
 * @param getChildren To find matches below the children that do not know it
 */
export function selectNavigationChildren(
  children: readonly NavigationNode[],
  { sort, text, limit }: Pick<NavigationQuery, "sort" | "text" | "limit">,
  getChildren: (
    node: NavigationNode,
  ) => readonly NavigationNode[] = NO_CHILDREN,
): NavigationChildren {
  const needle = text.trim().toLowerCase();
  const isMatch = ({ name, code }: NavigationNode) =>
    [name, code].some((value) => value?.toLowerCase().includes(needle));
  const hasMatchesBelow = (node: NavigationNode): boolean =>
    getChildren(node).some((child) => isMatch(child) || hasMatchesBelow(child));

  const matches = needle
    ? children
        .map((node) => ({
          ...node,
          hasMatchesBelow: node.hasMatchesBelow ?? hasMatchesBelow(node),
        }))
        .filter((node) => node.hasMatchesBelow || isMatch(node))
    : [...children];
  const compare = compareBy(sort);
  const containers = matches.filter(({ kind }) => kind !== "OBJECT");
  const objects = matches.filter(({ kind }) => kind === "OBJECT");
  return {
    nodes: [...containers.sort(compare), ...objects.sort(compare)].slice(
      0,
      limit,
    ),
    total: matches.length,
  };
}
