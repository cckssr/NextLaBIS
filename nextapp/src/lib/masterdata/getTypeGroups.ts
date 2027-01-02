import { runAsUser } from "@/lib/auth/getSession";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getServerCapabilities } from "@/lib/openbis/getServerCapabilities";
import { fetchTypeGroups } from "@/lib/openbis/typeGroups";
import type { TypeGroup } from "./typeGroups";
import { getTypeGroupsMock } from "./typeGroupsMock";

/**
 * Get all groups of object types.
 *
 * @returns `null` if the server has no groups, as openBIS 20.10
 */
export async function getTypeGroups(): Promise<TypeGroup[] | null> {
  const server = getOpenbisServer();
  if (!server) return getTypeGroupsMock();
  const { typeGroups } = await getServerCapabilities(server);
  return typeGroups ? runAsUser(fetchTypeGroups) : null;
}
