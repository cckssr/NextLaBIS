import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
import { OpenbisError } from "./OpenbisError";
import { callOpenbis, dto, type OpenbisSession } from "./rpc";

/**
 * Deletes an entity. openBIS moves collections, objects, and datasets to the
 * trash, together with what belongs to them. It deletes projects and spaces at
 * once and for good, but only empty ones.
 *
 * @returns The id of the deletion in the trash; `null` if there is none,
 *   because it is final or the entity was gone already
 */
export async function sendDeletion(
  session: OpenbisSession,
  kind: OpenbisEntityKind,
  permId: string,
  reason: string,
): Promise<string | null> {
  const request = ENTITY_REQUESTS[kind];
  const deletion = await callOpenbis<{ techId: string | number } | null>(
    session,
    request.delete,
    [[toPermId(kind, permId)], dto(request.deletionOptions, { reason })],
  );
  return deletion && String(deletion.techId);
}

const toDeletionId = (techId: string) =>
  dto("deletion.id.DeletionTechId", { techId });

/** What openBIS says if the place of an entity is in the trash as well. */
const MISSING_OWNER =
  /^Exception occurred inside.*\b(Sample|Data)PE\.|^No row with the given identifier exists: /s;

/**
 * Brings everything back that some deletions moved to the trash, also the
 * links to other entities: all or nothing.
 */
export async function sendRestore(
  session: OpenbisSession,
  ...deletionIds: string[]
): Promise<void> {
  try {
    await callOpenbis(session, "revertDeletions", [
      deletionIds.map(toDeletionId),
    ]);
  } catch (error) {
    if (error instanceof OpenbisError && MISSING_OWNER.test(error.message))
      throw new OpenbisError(
        "conflict",
        "It belongs to something else in the trash. Restore both together.",
      );
    throw error;
  }
}

/**
 * Deletes what some deletions moved to the trash for good: all or nothing.
 *
 * It does not use the option of openBIS to delete what depends on them as well,
 * because openBIS would not say what that was.
 *
 * @returns Ids of other deletions that have to go first; nothing was deleted
 *   then. Empty if everything was deleted
 */
export async function sendFinalDeletion(
  session: OpenbisSession,
  deletionIds: readonly string[],
): Promise<string[]> {
  try {
    await callOpenbis(session, "confirmDeletions", [
      deletionIds.map(toDeletionId),
    ]);
    return [];
  } catch (error) {
    if (!(error instanceof OpenbisError)) throw error;
    if (error.message.startsWith("Permanent deletion not possible because "))
      return [...error.message.matchAll(/^Deletion Set (\d+): /gm)].map(
        ([, id]) => id,
      );
    // openBIS does not say what is in a collection.
    if (error.message.startsWith("Experiment is being used"))
      throw new OpenbisError(
        "conflict",
        "Objects or datasets of this collection are in the trash as well. Select them, too.",
      );
    throw error;
  }
}
