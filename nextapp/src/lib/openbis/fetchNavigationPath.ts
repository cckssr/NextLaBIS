import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import type { NavigationNode } from "@/lib/navigation/model";
import type { EntityPageId } from "@/lib/utils/entityHref";
import { createDtoReader } from "./dtoReader";
import { fetchEntityPath } from "./fetchEntityPath";
import { fetchNavigationEntities } from "./fetchNavigationEntities";
import { fetchRelatives, isSamePlace, placeOf } from "./objectPlace";
import type { OpenbisSession } from "./rpc";
import { toRef } from "./toModel";

/**
 * Loads the parents above an object in the same place, from the top. With
 * several parents, the first one of each.
 */
async function fetchParentIds(
  session: OpenbisSession,
  permId: string,
): Promise<string[]> {
  const ids: string[] = [];
  for (let id: string | undefined = permId; id !== undefined;) {
    const answer = await fetchRelatives(session, id);
    const [object] = Object.values(answer);
    const reader = createDtoReader(answer);
    const place = object ? placeOf(reader, object) : null;
    const parent = object?.parents?.find((ref) =>
      isSamePlace(placeOf(reader, ref), place),
    );
    id =
      parent === undefined ? undefined : toRef(reader, "OBJECT", parent).permId;
    if (id !== undefined) ids.unshift(id);
  }
  return ids;
}

/**
 * Loads where an entity is in the side navigation, from the space down to it;
 * for a dataset down to its object or collection.
 *
 * @param permId For a space its code
 * @returns An empty list if it is not in the tree, as shared objects are
 */
export async function fetchNavigationPath(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
): Promise<NavigationNode[]> {
  const path = (await fetchEntityPath(session, kind, permId)).filter(
    (entity) => entity.kind !== "DATASET",
  );
  if (path[0]?.kind !== "SPACE") return [];
  const pages: EntityPageId[] = path.map((e) => ({
    kind: e.kind,
    id: e.permId,
  }));
  const last = pages[pages.length - 1];
  if (last.kind === "OBJECT") {
    const parentIds = await fetchParentIds(session, last.id);
    pages.splice(
      -1,
      0,
      ...parentIds.map((id) => ({ kind: "OBJECT" as const, id })),
    );
  }
  return fetchNavigationEntities(session, pages);
}
