import { runAsUser } from "@/lib/auth/getSession";
import { fetchElnSettings, fetchInventory } from "@/lib/openbis/elnSettings";
import { canManageTypes, fetchOwnRoles } from "@/lib/openbis/fetchSpaceRoles";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";
import { getInventoryMock } from "./mockProvider";
import type { InventorySettings } from "./model";

/** Get which spaces belong to the inventory. */
export const getInventory = async (): Promise<InventorySettings> =>
  getOpenbisServer() ? runAsUser(fetchInventory) : getInventoryMock();

/**
 * Get whether the user may put spaces into the inventory: an administrator of
 * a server with the ELN. Without an openBIS server, everyone may.
 */
export async function getCanChangeInventory(): Promise<boolean> {
  if (!getOpenbisServer()) return true;
  return runAsUser(async (session) => {
    const [roles, settings] = await Promise.all([
      fetchOwnRoles(session),
      fetchElnSettings(session),
    ]);
    return canManageTypes(roles) && settings.length > 0;
  });
}
