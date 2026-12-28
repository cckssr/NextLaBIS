import { runInSession } from "@/lib/auth/getSession";
import type { EntityPatch, EntitySaveResult } from "@/lib/entities/entityPatch";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { saveObjectMock } from "@/lib/objects/linkProvider";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { updateEntity } from "@/lib/openbis/updateEntity";

/**
 * Save the changes of an entity in one update.
 * Without an openBIS server, it accepts every change of a property or a
 * description and stores nothing; only the parents and children of objects are
 * kept until the server restarts, because they show on several pages.
 *
 * @param permId The permId of the entity; the code of a space
 * @throws OpenbisError `session` or `server`; everything the user can do
 *   something about is in the result
 */
export async function saveEntity(
  kind: OpenbisEntityKind,
  permId: string,
  patch: EntityPatch,
): Promise<EntitySaveResult> {
  if (!getOpenbisServer())
    return kind === "OBJECT" ? saveObjectMock(permId, patch) : { ok: true };
  return runInSession((session) => updateEntity(session, kind, permId, patch));
}
