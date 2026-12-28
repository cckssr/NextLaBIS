import { runAsUser } from "@/lib/auth/getSession";
import type { OpenbisEntity } from "@/lib/model/OpenBISModel";
import { fetchSpaceRoles } from "@/lib/openbis/fetchSpaceRoles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { canBeFrozen } from "./freezeState";
import { getSpaceCode } from "./spaceCode";

/**
 * Whether the user may freeze an entity, and there is something left to freeze.
 * openBIS allows it only to an administrator of the space or of the server; the
 * rights of the API (`getRights`) do not say so. Without an openBIS server,
 * everyone may.
 */
export async function getCanFreeze(entity: OpenbisEntity): Promise<boolean> {
  if (!canBeFrozen(entity)) return false;
  if (!getOpenbisServer()) return true;
  const roleIn = await runAsUser(fetchSpaceRoles);
  // No space has an empty code, so a shared object needs a role for the server.
  return roleIn(getSpaceCode(entity) ?? "") === "ADMIN";
}
