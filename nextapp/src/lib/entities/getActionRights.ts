import { runAsUser } from "@/lib/auth/getSession";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { hasMoveRight } from "@/lib/openbis/fetchMovePlaces";
import { fetchRights } from "@/lib/openbis/fetchRights";
import { fetchSpaceRoles } from "@/lib/openbis/fetchSpaceRoles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import type { ActionRights } from "./entityActions";
import { canBeFrozen, canFilesBeFrozen } from "./freezeState";
import { isMovable } from "./movePlace";
import { getSpaceCode } from "./spaceCode";

/**
 * Loads what the user may do with an entity as a whole. Something frozen can
 * still stop it. Without an openBIS server, everyone may do everything.
 */
export async function getActionRights(
  entity: OpenbisEntity,
): Promise<ActionRights> {
  if (!getOpenbisServer())
    return {
      canFreeze: canBeFrozen(entity),
      canFreezeFiles: canFilesBeFrozen(entity),
      canMove: isMovable(entity),
      canDelete: true,
    };
  const { kind, permId } = entity;
  return runAsUser(async (session) => {
    const [roleIn, rightsFor] = await Promise.all([
      fetchSpaceRoles(session),
      fetchRights(session, kind, [permId]),
    ]);
    const rights = rightsFor(permId);
    return {
      // Only an administrator of the space or of the server; `getRights` does
      // not say so. No space has an empty code, so a shared object needs a
      // role for the server.
      canFreeze:
        canBeFrozen(entity) && roleIn(getSpaceCode(entity) ?? "") === "ADMIN",
      canFreezeFiles: canFilesBeFrozen(entity) && rights.has("UPDATE"),
      canMove: isMovable(entity) && (await hasMoveRight(session, rights)),
      canDelete: rights.has("DELETE"),
    };
  });
}
