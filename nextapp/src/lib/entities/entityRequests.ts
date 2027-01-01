import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { readErrorCode } from "@/lib/logging/errorCode";
import { announceNavigationChange } from "@/lib/navigation/navigationChange";
import { entityHref, entityKindPath } from "@/lib/utils/entityHref";
import type { AnyEntityCreation } from "./entityCreation";
import type { EntityPatch, EntitySaveResult } from "./entityPatch";
import type { EntityCreationResult } from "./newEntity";

/** Below it, entities have the same paths as their pages. */
export const ENTITIES_ROUTE = "/api/entities";

export const SESSION_ENDED =
  "Your session has ended. Sign in again in another browser tab, then try again.";

/** Saves the changes of any entity. */
export type SaveAnyEntity = (
  kind: OpenbisEntityKind,
  permId: string,
  patch: EntityPatch,
) => Promise<EntitySaveResult>;

async function send<T extends { ok: boolean }>(
  method: "PATCH" | "POST",
  path: string,
  body: unknown,
  /** Shown if the server fails; otherwise the form has its own text. */
  failedText?: string,
): Promise<T | { ok: false; formError?: string; errorCode?: string }> {
  const response = await fetch(ENTITIES_ROUTE + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  // Unlike when reading, the login page must not replace the unsaved changes.
  if (response.status === 401) return { ok: false, formError: SESSION_ENDED };
  if (!response.ok) {
    const errorCode = readErrorCode(response);
    return { ok: false, formError: failedText, errorCode };
  }
  const result: T = await response.json();
  // A new entity, name, or parent.
  if (result.ok) announceNavigationChange();
  return result;
}

/**
 * Asks the server to save the changes of an entity.
 *
 * @returns Without a `formError` if nobody knows whether they were saved
 * @throws If the server did not answer
 */
export const requestSave: SaveAnyEntity = (kind, permId, patch) =>
  send<EntitySaveResult>("PATCH", entityHref(kind, permId), patch);

const CREATION_UNKNOWN =
  "The server did not answer. Check in another browser tab whether it was created before you try again.";

/** Asks the server to create an entity. */
export async function requestCreation({
  kind,
  data,
}: AnyEntityCreation): Promise<EntityCreationResult> {
  try {
    return await send<EntityCreationResult>(
      "POST",
      entityKindPath(kind),
      data,
      CREATION_UNKNOWN,
    );
  } catch {
    // Trying again could create it twice.
    return { ok: false, formError: CREATION_UNKNOWN };
  }
}
