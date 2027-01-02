import type { Metadata } from "next";

import { InventorySpaces } from "@/components/settings/InventorySpaces.client";
import { getInventory } from "@/lib/eln/getInventory";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";

export const metadata: Metadata = { title: "Inventory" };

/** Which spaces are in the inventory, and which in the lab notebook. */
export default async function InventoryPage() {
  const [{ spaces }, canChange] = await Promise.all([
    getInventory(),
    getCanManageTypes(),
  ]);
  return <InventorySpaces spaces={spaces} canChange={canChange} />;
}
