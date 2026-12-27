import type {
  NavigationChildren,
  NavigationNode,
  NavigationQuery,
} from "@/lib/navigation/model";
import { selectNavigationChildren } from "@/lib/navigation/selectNavigationChildren";
import type {
  ExperimentDto,
  ProjectDto,
  SampleDto,
  SearchResultDto,
  SpaceDto,
} from "./dto";
import { createDtoReader } from "./dtoReader";
import { fetchInventorySpaces } from "./fetchInventorySpaces";
import { fetchNavigationMatches } from "./fetchNavigationMatches";
import {
  NODE,
  OBJECT_NODE_FIELDS,
  toCollectionNode,
  toObjectNode,
  toProjectNode,
  toSpaceNode,
} from "./navigationNodes";
import { fetchRelatives, placeOf, withPlace, type Place } from "./objectPlace";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";
import {
  collections,
  objects,
  projects,
  spaces,
  withCode,
  withPermId,
} from "./searchCriteria";
import { toRef } from "./toModel";

const search = <T>(
  session: OpenbisSession,
  method: string,
  criteria: unknown,
  fetchOptions: unknown,
) => callOpenbis<SearchResultDto<T>>(session, method, [criteria, fetchOptions]);

/** Loads the spaces, projects, or collections directly below a place. */
async function fetchContainers(
  session: OpenbisSession,
  parent: Place | null,
): Promise<NavigationNode[]> {
  if (parent === null) {
    const [found, isInventory] = await Promise.all([
      search<SpaceDto>(session, "searchSpaces", spaces(), NODE.SPACE),
      fetchInventorySpaces(session),
    ]);
    const reader = createDtoReader(found);
    return found.objects.map((ref) => toSpaceNode(reader, ref, isInventory));
  }
  switch (parent.kind) {
    case "SPACE": {
      const found = await search<ProjectDto>(
        session,
        "searchProjects",
        projects(spaces(withCode(parent.permId))),
        NODE.PROJECT,
      );
      const reader = createDtoReader(found);
      return found.objects.map((ref) => toProjectNode(reader, ref));
    }
    case "PROJECT": {
      const found = await search<ExperimentDto>(
        session,
        "searchExperiments",
        collections(projects(withPermId(parent.permId))),
        NODE.COLLECTION,
      );
      const reader = createDtoReader(found);
      return found.objects.map((ref) => toCollectionNode(reader, ref));
    }
    case "COLLECTION":
      return [];
  }
}

const OBJECTS = dto("sample.fetchoptions.SampleFetchOptions", {
  ...OBJECT_NODE_FIELDS,
  parents: dto("sample.fetchoptions.SampleFetchOptions"),
});

/** The objects of a place as the tree nests them. */
interface PlaceObjects {
  /** Those without a parent in this place. */
  top: NavigationNode[];
  /** By the permId of the parent; an object can be below several. */
  childrenOf: Map<string, NavigationNode[]>;
}

/**
 * Loads all objects of a place: openBIS can neither sort by name nor tell
 * which objects have no parent in the same place.
 */
async function fetchPlaceObjects(
  session: OpenbisSession,
  place: Place,
): Promise<PlaceObjects> {
  const found = await search<SampleDto>(
    session,
    "searchSamples",
    objects(...withPlace(place)),
    OBJECTS,
  );
  const reader = createDtoReader(found);
  const rows = found.objects.map((ref) => ({
    ref,
    permId: toRef(reader, "OBJECT", ref).permId,
    parentIds: (reader.read(ref).parents ?? []).map(
      (parent) => toRef(reader, "OBJECT", parent).permId,
    ),
  }));
  const inPlace = new Set(rows.map(({ permId }) => permId));
  const withChildren = new Set(rows.flatMap(({ parentIds }) => parentIds));

  const top: NavigationNode[] = [];
  const childrenOf: PlaceObjects["childrenOf"] = new Map();
  for (const { ref, permId, parentIds } of rows) {
    const node = toObjectNode(reader, ref, withChildren.has(permId));
    const parents = parentIds.filter((id) => inPlace.has(id));
    if (parents.length === 0) top.push(node);
    for (const parent of parents) {
      const siblings = childrenOf.get(parent);
      if (siblings) siblings.push(node);
      else childrenOf.set(parent, [node]);
    }
  }
  return { top, childrenOf };
}

/**
 * Loads one level of the side navigation: the spaces, or what is below an
 * entity. An object is below its parents in the same place, otherwise directly
 * in its place (`objectPlace.ts`).
 */
export async function fetchNavigationChildren(
  session: OpenbisSession,
  query: NavigationQuery,
): Promise<NavigationChildren> {
  const { parent } = query;
  const text = query.text.trim();

  if (parent?.kind === "OBJECT") {
    const answer = await fetchRelatives(session, parent.permId);
    const [object] = Object.values(answer);
    const place = object ? placeOf(createDtoReader(answer), object) : null;
    if (!place) return { nodes: [], total: 0 };
    const { childrenOf } = await fetchPlaceObjects(session, place);
    const below = (permId: string) => childrenOf.get(permId) ?? [];
    return selectNavigationChildren(below(parent.permId), query, (node) =>
      below(node.permId),
    );
  }

  if (parent?.kind === "DATASET") return { nodes: [], total: 0 };
  const place = parent as Place | null;
  const [containers, { top, childrenOf }] = await Promise.all([
    fetchContainers(session, place),
    place
      ? fetchPlaceObjects(session, place)
      : { top: [], childrenOf: new Map<string, NavigationNode[]>() },
  ]);
  const hasMatches =
    text && containers.length > 0
      ? await fetchNavigationMatches(session, parent, containers, text)
      : null;
  return selectNavigationChildren(
    [
      ...containers.map((node) =>
        hasMatches ? { ...node, hasMatchesBelow: hasMatches(node) } : node,
      ),
      ...top,
    ],
    query,
    (node) => childrenOf.get(node.permId) ?? [],
  );
}
