import type { OpenbisEntityKind } from "@/lib/model/OpenBISModel";
import { ENTITY_REQUESTS, toPermId } from "./entityRequests";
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

/**
 * Brings everything back that one deletion moved to the trash, also the links
 * to other entities.
 */
export async function sendRestore(
  session: OpenbisSession,
  deletionId: string,
): Promise<void> {
  await callOpenbis(session, "revertDeletions", [
    [dto("deletion.id.DeletionTechId", { techId: deletionId })],
  ]);
}
