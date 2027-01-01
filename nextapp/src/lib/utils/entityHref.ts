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

/**
 * Id of the place of a new entity: the path of its page. A permId would not
 * do, because on openBIS 20.10 a project and a collection can have the same.
 */
export const toPlaceId = ({ kind, permId }: EntityPlaceRef) =>
  entityHref(kind, permId);

interface EntityPlaceRef {
  kind: "SPACE" | "PROJECT" | "COLLECTION";
  permId: string;
}

/** What is known about an entity before it is created. */
export interface NewEntityStart {
  /** Space, project, or collection it will be in (`toPlaceId`); not for spaces. */
  placeId?: string;
  /** Not for spaces and projects, which have no type. */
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
  kind: "SPACE" | "PROJECT" | "COLLECTION" | "OBJECT",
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

/** Path of all entities of a kind, e.g. `/object`; only the API has it. */
export const entityKindPath = (kind: OpenbisEntityKind) =>
  `/${ROUTE_SEGMENT[kind]}`;

/** The kind of a segment such as `object`, or `null` if there is none. */
export const parseEntityKind = (segment: string) =>
  (Object.keys(ROUTE_SEGMENT) as OpenbisEntityKind[]).find(
    (kind) => ROUTE_SEGMENT[kind] === segment,
  ) ?? null;

/** What an entity page is about, as in its URL. */
export interface EntityPageId {
  kind: OpenbisEntityKind;
  /** Space code for a space, permId for every other kind. */
  id: string;
}

/** The entity of a pathname, or `null` if it is no entity page. */
export function parseEntityHref(pathname: string): EntityPageId | null {
  const [, segment, id] = pathname.split("/");
  const kind = parseEntityKind(segment);
  if (!kind || !id) return null;
  try {
    return { kind, id: decodeURIComponent(id) };
  } catch {
    return null;
  }
}
