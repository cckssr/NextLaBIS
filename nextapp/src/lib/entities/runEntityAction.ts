import { runInSession } from "@/lib/auth/getSession";
import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { sendDeletion, sendRestore } from "@/lib/openbis/sendDeletion";
import { sendFreeze } from "@/lib/openbis/sendFreeze";
import { sendMove } from "@/lib/openbis/sendMove";
import { sendTagPatch } from "@/lib/openbis/sendTagPatch";
import { toSaveFailure } from "@/lib/openbis/saveFailure";
import type {
  ChangeTags,
  DeleteEntity,
  EntityActionResult,
  MoveEntity,
  RestoreDeletion,
} from "./entityActions";
import { changeTagsMock, freezeEntityMock } from "./entityActionsMock";
import type { FreezeScope } from "./freezeState";
import {
  deleteEntityMock,
  moveEntityMock,
  restoreDeletionMock,
} from "./movesAndDeletionsMock";

type Refusal = Extract<EntityActionResult, { ok: false }>;

/** @throws The error itself if the user can do nothing about it */
export function toActionFailure(error: unknown): Refusal {
  const { formError } = toSaveFailure(error, {});
  return { ok: false, error: formError ?? "openBIS refused it." };
}

/** @throws The error itself if the user can do nothing about it */
async function run<T extends object | void>(
  action: () => T | Promise<T>,
): Promise<({ ok: true } & T) | Refusal> {
  try {
    return { ok: true, ...(await action()) };
  } catch (error) {
    return toActionFailure(error);
  }
}

/**
 * Freezes an entity for good, but not what is in it. openBIS allows it only to
 * an administrator of the space or of the server, but the files alone to
 * everyone who may change the entity.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export function freezeEntity(
  kind: OpenbisEntityKind,
  permId: string,
  scope: FreezeScope,
): Promise<EntityActionResult> {
  return run(() =>
    getOpenbisServer()
      ? runInSession((session) => sendFreeze(session, kind, permId, scope))
      : freezeEntityMock(kind, permId, scope),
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

/**
 * Moves an entity to another place, with what belongs to it. openBIS 20.10
 * asks for a power user in both places.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export const moveEntity: MoveEntity = (kind, permId, place) =>
  run(() =>
    getOpenbisServer()
      ? runInSession((session) => sendMove(session, kind, permId, place))
      : moveEntityMock(kind, permId, place),
  );

/**
 * Deletes an entity. Collections, objects, and datasets go to the trash,
 * projects and spaces are gone for good.
 * Without an openBIS server, it lasts until the server restarts.
 *
 * @throws OpenbisError `session` or `server`
 */
export const deleteEntity: DeleteEntity = (kind, permId, reason) =>
  run(async () => ({
    deletionId: getOpenbisServer()
      ? await runInSession((session) =>
          sendDeletion(session, kind, permId, reason),
        )
      : deleteEntityMock(kind, permId, reason),
  }));

/**
 * Brings back what deletions moved to the trash. openBIS allows it to whoever
 * deleted it, and to administrators.
 *
 * @throws OpenbisError `session` or `server`
 */
export const restoreDeletion: RestoreDeletion = (...deletionIds) =>
  run(() =>
    getOpenbisServer()
      ? runInSession((session) => sendRestore(session, ...deletionIds))
      : restoreDeletionMock(...deletionIds),
  );
