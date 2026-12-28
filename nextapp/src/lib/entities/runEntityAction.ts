import { runInSession } from "@/lib/auth/getSession";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { sendFreeze } from "@/lib/openbis/sendFreeze";
import { sendTagPatch } from "@/lib/openbis/sendTagPatch";
import { toSaveFailure } from "@/lib/openbis/saveFailure";
import type { ChangeTags, EntityActionResult } from "./entityActions";
import { changeTagsMock, freezeEntityMock } from "./entityActionsMock";
import type { FreezeFlag } from "./freezeState";

/** @throws The error itself if the user can do nothing about it */
async function run(action: () => unknown): Promise<EntityActionResult> {
  try {
    await action();
    return { ok: true };
  } catch (error) {
    const { formError } = toSaveFailure(error, {});
    return { ok: false, error: formError ?? "openBIS refused it." };
  }
}

/**
 * Freezes an entity for good, but not what is in it. openBIS allows it only to
 * an administrator of the space or of the server.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export function freezeEntity(
  kind: OpenbisEntityKind,
  permId: string,
  flags: FreezeFlag[],
): Promise<EntityActionResult> {
  return run(() =>
    getOpenbisServer()
      ? runInSession((session) => sendFreeze(session, kind, permId, flags))
      : freezeEntityMock(kind, permId, flags),
  );
}

/**
 * Changes the tags the user has on an entity. The right to see it is enough.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export const changeTags: ChangeTags = (kind, permId, patch) =>
  run(() =>
    getOpenbisServer()
      ? runInSession((session) => sendTagPatch(session, kind, permId, patch))
      : changeTagsMock(kind, permId, patch),
  );
