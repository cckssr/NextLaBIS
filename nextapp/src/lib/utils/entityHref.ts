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

/** What is known about an object before it is created. */
export interface NewObjectStart {
  /** permId of the project or collection it will be in. */
  placeId?: string;
  typeCode?: string;
  /** permId of the object to duplicate; it decides the type. */
  sourceId?: string;
  /** Another one follows after it. */
  another?: boolean;
}

/** Address of the page for a new object, matching `src/app/(app)/(misc)/create/object`. */
export function newObjectHref(start: NewObjectStart = {}): string {
  const { placeId, typeCode, sourceId, another } = start;
  const params = new URLSearchParams();
  if (typeCode) params.set("type", typeCode);
  if (sourceId) params.set("from", sourceId);
  if (placeId) params.set("in", placeId);
  if (another) params.set("another", "1");
  return ["/create/object", params.toString()].filter(Boolean).join("?");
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
