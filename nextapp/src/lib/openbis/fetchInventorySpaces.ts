import { getSpaceUse } from "@/lib/eln/inventory";
import { fetchElnSettings } from "./elnSettings";
import type { OpenbisSession } from "./rpc";

/**
 * Loads which spaces belong to the inventory, from the settings of the
 * openBIS ELN. Its defaults apply if the user may not see the settings.
 *
 * @returns Whether the space with a code belongs to the inventory
 */
export async function fetchInventorySpaces(
  session: OpenbisSession,
): Promise<(spaceCode: string) => boolean> {
  const useOf = getSpaceUse(await fetchElnSettings(session));
  return (code) => useOf(code) !== "NOTEBOOK";
}
