import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

const ROUTE_SEGMENT: Record<OpenbisEntityKind, string> = {
  SPACE: "space",
  PROJECT: "project",
  COLLECTION: "collection",
  OBJECT: "object",
  DATASET: "dataset",
};

/**
 * Route of an entity page, matching `src/app/(app)/(entities)/<kind>/[id]`.
 *
 * @param kind - Entity kind
 * @param id - Space code for a space, permId for every other kind
 * @returns Path such as `/space/SPACE_ONE` or `/object/20240115093015001-5001`
 */
export function entityHref(kind: OpenbisEntityKind, id: string): string {
  return `/${ROUTE_SEGMENT[kind]}/${encodeURIComponent(id)}`;
}

/** What is known about an entity before it is created. */
export interface NewEntityStart {
  /** permId of the space, project, or collection it will be in. */
  placeId?: string;
  /** Not for projects, which have no type. */
  typeCode?: string;
  /** permId of the object to duplicate; it decides the type. */
  sourceId?: string;
  /** permId of the object the new one is made from, its first parent. */
  parentId?: string;
  /** Another object follows after it. */
  another?: boolean;
}

/** Address of the page for a new entity, matching `src/app/(app)/(misc)/create/<kind>`. */
export function newEntityHref(
  kind: "PROJECT" | "COLLECTION" | "OBJECT",
  { placeId, typeCode, sourceId, parentId, another }: NewEntityStart = {},
): string {
  const params = new URLSearchParams();
  if (typeCode) params.set("type", typeCode);
  if (sourceId) params.set("from", sourceId);
  if (parentId) params.set("parent", parentId);
  if (placeId) params.set("in", placeId);
  if (another) params.set("another", "1");
  return [`/create/${ROUTE_SEGMENT[kind]}`, params.toString()]
    .filter(Boolean)
    .join("?");
}

/** What an entity page is about, as in its URL. */
export interface EntityPageId {
  kind: OpenbisEntityKind;
  /** Space code for a space, permId for every other kind. */
  id: string;
}

/** The entity of a pathname, or `null` if it is no entity page. */
export function parseEntityHref(pathname: string): EntityPageId | null {
  const [, segment, id] = pathname.split("/");
  const kind = (Object.keys(ROUTE_SEGMENT) as OpenbisEntityKind[]).find(
    (key) => ROUTE_SEGMENT[key] === segment,
  );
  if (!kind || !id) return null;
  try {
    return { kind, id: decodeURIComponent(id) };
  } catch {
    return null;
  }
}
