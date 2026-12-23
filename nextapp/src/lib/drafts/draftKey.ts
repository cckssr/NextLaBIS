import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";

/** Whose draft it is, and of what. */
export interface DraftTarget {
  /** Test and production servers can use the same permIds. */
  instance: string;
  /** People can share a browser. */
  userId: string;
  kind: OpenbisEntityKind;
  /** permId, or an id made up by the browser for an entity not created yet. */
  id: { permId: string } | { draftId: string };
}

/** Key of a local draft. */
export function toDraftKey({ instance, userId, kind, id }: DraftTarget) {
  const idParts = "permId" in id ? ["entity", id.permId] : ["new", id.draftId];
  return JSON.stringify([instance, userId, kind, ...idParts]);
}
