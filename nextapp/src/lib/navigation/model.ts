import type {
  OpenbisEntityKind,
  OpenbisPermId,
} from "@/lib/model/OpenBISModel";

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
}

/** Order of objects. Spaces, projects and collections are always by name. */
export type NavigationSort = "name" | "changed" | "created";

export interface NavigationQuery {
  /** `null` for the spaces. */
  parent: Pick<NavigationNode, "kind" | "permId"> | null;
  sort: NavigationSort;
  /** Part of the name or code. */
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

export function navigationLabel(
  node: Pick<NavigationNode, "name" | "code">,
): string {
  return node.name ?? node.code;
}
