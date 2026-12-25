// Mock data provider for the side navigation
// This will be replaced with real openBIS API calls in Phase 2

import {
  allMockCollections,
  allMockDatasets,
  allMockObjects,
  allMockProjects,
  allMockSpaces,
} from "@/lib/mocks/mockEntities";
import { withMockName } from "@/lib/mocks/mockEntityProperties";
import { labStockContent } from "@/lib/mocks/mockLabStock";
import type {
  OpenbisCollection,
  OpenbisDataset,
  OpenbisEntityKind,
  OpenbisObject,
  OpenbisPermId,
  OpenbisProject,
  OpenbisSpace,
} from "@/lib/model/OpenBISModel";
import type {
  NavigationChildren,
  NavigationNode,
  NavigationQuery,
} from "./model";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { selectNavigationChildren } from "./selectNavigationChildren";

type NavigationEntity =
  | OpenbisSpace
  | OpenbisProject
  | OpenbisCollection
  | OpenbisObject
  | OpenbisDataset;

/** Stands for the setting "Inventory Spaces" of the ELN. */
const INVENTORY_SPACES = [labStockContent.space.code];

const entities: NavigationEntity[] = [
  ...allMockSpaces.map(({ space }) => space),
  ...allMockProjects,
  ...allMockCollections,
  ...allMockObjects,
  ...allMockDatasets,
];

/** The collection, project or space an object is in. */
function placeOf(object: OpenbisObject): OpenbisPermId | undefined {
  return (object.collection ?? object.project ?? object.space)?.permId;
}

/**
 * The entities above this one in the tree. An object stands below its parents
 * in the same place, otherwise directly in its place. A parent somewhere else,
 * e.g. a chemical, would get every object that used it. Empty for spaces, and
 * for shared objects and datasets, which are not in the tree.
 */
function parentIdsOf(entity: NavigationEntity): OpenbisPermId[] {
  switch (entity.kind) {
    case "SPACE":
    case "DATASET":
      return [];
    case "PROJECT":
      return entity.space ? [entity.space.permId] : [];
    case "COLLECTION":
      return entity.project ? [entity.project.permId] : [];
    case "OBJECT": {
      const place = placeOf(entity);
      if (!place) return [];
      const parents = allMockObjects.filter(
        (object) =>
          placeOf(object) === place &&
          entity.parents?.some(({ permId }) => permId === object.permId),
      );
      return parents.length > 0 ? parents.map(({ permId }) => permId) : [place];
    }
  }
}

const parentIds = new Map(
  entities.map((entity) => [entity.permId, parentIdsOf(entity)]),
);

function toNode(entity: NavigationEntity): NavigationNode {
  const { kind, permId, code, registrationDate } = entity;
  const node: NavigationNode = {
    kind,
    permId,
    code,
    name:
      entity.kind === "SPACE" || entity.kind === "PROJECT"
        ? null
        : withMockName(entity).name,
    registrationDate,
    modificationDate: entity.modificationDate ?? registrationDate,
    hasChildren: [...parentIds.values()].some((ids) => ids.includes(permId)),
  };
  if (kind === "SPACE") {
    node.section = INVENTORY_SPACES.includes(code)
      ? "INVENTORY"
      : "LAB_NOTEBOOK";
  }
  return node;
}

const nodes = new Map(
  entities.map((entity) => [entity.permId, toNode(entity)]),
);

const spaces = [...nodes.values()].filter(({ kind }) => kind === "SPACE");

const childrenOf = new Map<OpenbisPermId, NavigationNode[]>();
for (const [permId, parents] of parentIds) {
  const node = nodes.get(permId);
  if (!node) continue;
  for (const parent of parents) {
    childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), node]);
  }
}

/** One level of the tree, see `getNavigationChildren`. */
export function getNavigationChildrenMock(
  query: NavigationQuery,
): NavigationChildren {
  const children = query.parent
    ? (childrenOf.get(query.parent.permId) ?? [])
    : spaces;
  return selectNavigationChildren(
    children,
    query,
    ({ permId }) => childrenOf.get(permId) ?? [],
  );
}

/** Where an entity is in the tree, see `getNavigationPath`. */
export function getNavigationPathMock(
  kind: OpenbisEntityKind,
  id: string,
): NavigationNode[] {
  let permId: string | undefined = id;
  if (kind === "DATASET") {
    const dataset = allMockDatasets.find((d) => d.permId === id);
    permId = (dataset?.object ?? dataset?.collection)?.permId;
  }
  const path: NavigationNode[] = [];
  let node = nodes.get(permId as OpenbisPermId);
  while (node) {
    path.unshift(node);
    node = nodes.get(parentIds.get(node.permId)?.[0] as OpenbisPermId);
  }
  // Shared objects are not in the tree.
  return path[0]?.kind === "SPACE" ? path : [];
}

/** Entities by their id, see `getNavigationEntities`. */
export function getNavigationEntitiesMock(
  pages: EntityPageId[],
): NavigationNode[] {
  return pages
    .map(({ kind, id }) => {
      const node = nodes.get(id as OpenbisPermId);
      return node?.kind === kind ? node : undefined;
    })
    .filter((node) => node !== undefined);
}
