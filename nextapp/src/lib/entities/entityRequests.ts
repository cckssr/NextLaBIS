import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { entityHref } from "@/lib/utils/entityHref";
import type { EntityPatch, EntitySaveResult } from "./entityPatch";

/** Below it, entities have the same paths as their pages. */
export const ENTITIES_ROUTE = "/api/entities";

export const SESSION_ENDED =
  "Your session has ended. Sign in again in another browser tab, then save again.";

/** Saves the changes of any entity. */
export type SaveAnyEntity = (
  kind: OpenbisEntityKind,
  permId: string,
  patch: EntityPatch,
) => Promise<EntitySaveResult>;

/**
 * Asks the server to save the changes of an entity.
 *
 * @throws If nobody knows whether they were saved
 */
export const requestSave: SaveAnyEntity = async (kind, permId, patch) => {
  const response = await fetch(ENTITIES_ROUTE + entityHref(kind, permId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  // Unlike when reading, the login page must not replace the unsaved changes.
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok) throw new Error(`HTTP status ${response.status}`);
  return response.json();
};
