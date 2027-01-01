import { runAsUser } from "@/lib/auth/getSession";
import { canManageTypes, fetchOwnRoles } from "@/lib/openbis/fetchSpaceRoles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/** Get whether the user may change types. Without an openBIS server, everyone may. */
export async function getCanManageTypes(): Promise<boolean> {
  if (!getOpenbisServer()) return true;
  return runAsUser(async (session) =>
    canManageTypes(await fetchOwnRoles(session)),
  );
}
