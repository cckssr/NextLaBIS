import { runInSession } from "@/lib/auth/getSession";
import { toActionFailure } from "@/lib/entities/runEntityAction";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { sendFinalDeletion } from "@/lib/openbis/sendDeletion";
import { deleteForGoodMock } from "./mockProvider";
import type { DeleteForGood } from "./trash";

/**
 * Deletes what is in the trash for good. openBIS allows it only to an
 * administrator of every space it is from.
 *
 * @returns Other deletions in the trash that belong to these, if there are any;
 *   nothing was deleted then
 * @throws OpenbisError `session` or `server`
 */
export const deleteForGood: DeleteForGood = async (...deletionIds) => {
  try {
    const blockedBy = getOpenbisServer()
      ? await runInSession((session) => sendFinalDeletion(session, deletionIds))
      : deleteForGoodMock(deletionIds);
    return blockedBy.length === 0
      ? { ok: true }
      : {
          ok: false,
          error: "Something else in the trash belongs to it.",
          blockedBy,
        };
  } catch (error) {
    return toActionFailure(error);
  }
};
