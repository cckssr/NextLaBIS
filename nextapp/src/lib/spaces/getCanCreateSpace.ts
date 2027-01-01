import { runAsUser } from "@/lib/auth/getSession";
import { canCreateSpaces, fetchOwnRoles } from "@/lib/openbis/fetchSpaceRoles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/** Get whether the user may create spaces. Without an openBIS server, everyone may. */
export async function getCanCreateSpace(): Promise<boolean> {
  if (!getOpenbisServer()) return true;
  return runAsUser(async (session) =>
    canCreateSpaces(await fetchOwnRoles(session)),
  );
}
