import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

const ROUTE_SEGMENT: Record<OpenbisEntityKind, string> = {
  SPACE: "space",
  PROJECT: "project",
  COLLECTION: "collection",
  OBJECT: "object",
  DATASET: "dataset",
};

/**
 * Route of an entity page, matching `src/app/(entities)/<kind>/[id]`.
 *
 * @param kind - Entity kind
 * @param id - Space code for a space, permId for every other kind
 * @returns Path such as `/space/SPACE_ONE` or `/object/20240115093015001-5001`
 */
export function entityHref(kind: OpenbisEntityKind, id: string): string {
  return `/${ROUTE_SEGMENT[kind]}/${encodeURIComponent(id)}`;
}
