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

const COMPARE_OBJECTS: Record<NavigationSort, typeof byLabel> = {
  name: byLabel,
  changed: (a, b) =>
    b.modificationDate.getTime() - a.modificationDate.getTime() ||
    byLabel(a, b),
  created: (a, b) =>
    b.registrationDate.getTime() - a.registrationDate.getTime() ||
    byLabel(a, b),
};

const NO_CHILDREN = () => [];

/**
 * The part of all children that a query asks for. Collections come before
 * the objects next to them.
 *
 * @param getChildren To find matches below the children.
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
        .map((node) => ({ ...node, hasMatchesBelow: hasMatchesBelow(node) }))
        .filter((node) => node.hasMatchesBelow || isMatch(node))
    : [...children];
  const containers = matches.filter(({ kind }) => kind !== "OBJECT");
  const objects = matches.filter(({ kind }) => kind === "OBJECT");
  return {
    nodes: [
      ...containers.sort(byLabel),
      ...objects.sort(COMPARE_OBJECTS[sort]),
    ].slice(0, limit),
    total: matches.length,
  };
}
