import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";
import type { EntityPageId } from "@/lib/utils/entityHref";

/**
 * Part of the navigation a space belongs to. openBIS itself does not know it;
 * it is a setting of the ELN-LIMS UI.
 */
export type NavigationSection = "LAB_NOTEBOOK" | "INVENTORY";

/** An entity in the side navigation. */
export interface NavigationNode {
  kind: OpenbisEntityKind;
  permId: OpenbisPermId;
  code: string;
  /** `null` if the entity has no name; the code is shown then. */
  name: string | null;
  registrationDate: Date;
  modificationDate: Date;
  /** `undefined` if only loading them can tell. */
  hasChildren?: boolean;
  /** In a query with `text`: whether an entity below this one matches it. */
  hasMatchesBelow?: boolean;
  /** Only for spaces. */
  section?: NavigationSection;
}

/** Order of the entries of every level. */
export interface NavigationSort {
  /** The dates are those of the entity itself, not of what is below it. */
  by: "changed" | "created" | "name";
  direction: "asc" | "desc";
}

/** The newest first, but names from A to Z. */
export const DEFAULT_SORT_DIRECTION: Record<
  NavigationSort["by"],
  NavigationSort["direction"]
> = { changed: "desc", created: "desc", name: "asc" };

export interface NavigationQuery {
  /** `null` for the spaces. */
  parent: Pick<NavigationNode, "kind" | "permId"> | null;
  sort: NavigationSort;
  /**
   * Part of the name or code. Leaves the children that match, and those with a
   * match anywhere below them.
   */
  text: string;
  limit: number;
}

export interface NavigationChildren {
  nodes: NavigationNode[];
  /** Number of children that match, also beyond `limit`. */
  total: number;
}

export type LoadNavigationChildren = (
  query: NavigationQuery,
) => Promise<NavigationChildren>;

/**
 * From the space down to an entity; for a dataset down to its object or
 * collection. Empty if it is not in the tree. For a space, `id` is its code.
 */
export type LoadNavigationPath = (
  kind: OpenbisEntityKind,
  id: string,
) => Promise<NavigationNode[]>;

/** In the same order; without those that are unknown or not readable. */
export type LoadNavigationEntities = (
  pages: EntityPageId[],
) => Promise<NavigationNode[]>;

/**
 * Identifies an entity among those of all kinds. The permId alone does not: on
 * openBIS 20.10, a project and a collection can have the same one.
 */
export function navigationKey({
  kind,
  permId,
}: Pick<NavigationNode, "kind" | "permId">): string {
  return `${kind}:${permId}`;
}

export function navigationLabel(
  node: Pick<NavigationNode, "name" | "code">,
): string {
  return node.name ?? node.code;
}
