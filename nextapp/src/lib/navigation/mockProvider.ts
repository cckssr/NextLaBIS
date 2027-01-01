// Mock data provider for the side navigation
// This will be replaced with real openBIS API calls in Phase 2

import {
  getMockCollections,
  getMockDatasets,
  getMockObjects,
  getMockProjects,
  getMockSpaces,
} from "@/lib/mocks/mockEntities";
import { getMockRevision } from "@/lib/mocks/createdEntities";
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
const isInventory = (code: string) => code === labStockContent.space.code;

const loadEntities = (): NavigationEntity[] => [
  ...getMockSpaces(),
  ...getMockProjects(),
  ...getMockCollections(),
  ...getMockObjects(),
  ...getMockDatasets(),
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
function parentIdsOf(
  entity: NavigationEntity,
  places: ReadonlyMap<OpenbisPermId, OpenbisPermId | undefined>,
): OpenbisPermId[] {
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
      const parents = (entity.parents ?? [])
        .map(({ permId }) => permId)
        .filter((permId) => places.get(permId) === place);
      return parents.length > 0 ? parents : [place];
    }
  }
}

function toNode(entity: NavigationEntity, isParent: boolean): NavigationNode {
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
    hasChildren: isParent,
  };
  if (kind === "SPACE") {
    node.section = isInventory(code) ? "INVENTORY" : "LAB_NOTEBOOK";
  }
  return node;
}

function buildTree() {
  const entities = loadEntities();
  const places = new Map(
    getMockObjects().map((object) => [object.permId, placeOf(object)]),
  );
  const parentIds = new Map(
    entities.map((entity) => [entity.permId, parentIdsOf(entity, places)]),
  );
  const withChildren = new Set([...parentIds.values()].flat());
  const nodes = new Map(
    entities.map((entity) => [
      entity.permId,
      toNode(entity, withChildren.has(entity.permId)),
    ]),
  );
  const childrenOf = new Map<OpenbisPermId, NavigationNode[]>();
  for (const [permId, parents] of parentIds) {
    const node = nodes.get(permId);
    if (!node) continue;
    for (const parent of parents) {
      childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), node]);
    }
  }
  return { parentIds, nodes, childrenOf };
}

let tree: ReturnType<typeof buildTree> | undefined;
let builtWith: ReturnType<typeof getMockRevision> | undefined;

/** The tree, built again after the user changed what it shows. */
function getTree() {
  if (!tree || builtWith !== getMockRevision()) {
    tree = buildTree();
    builtWith = getMockRevision();
  }
  return tree;
}

/** One level of the tree, see `getNavigationChildren`. */
export function getNavigationChildrenMock(
  query: NavigationQuery,
): NavigationChildren {
  const { nodes, childrenOf } = getTree();
  const children = query.parent
    ? (childrenOf.get(query.parent.permId) ?? [])
    : [...nodes.values()].filter(({ kind }) => kind === "SPACE");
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
  const { nodes, parentIds } = getTree();
  let permId: string | undefined = id;
  if (kind === "DATASET") {
    const dataset = getMockDatasets().find((d) => d.permId === id);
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
  const { nodes } = getTree();
  return pages
    .map(({ kind, id }) => {
      const node = nodes.get(id as OpenbisPermId);
      return node?.kind === kind ? node : undefined;
    })
    .filter((node) => node !== undefined);
}
