import type { Metadata } from "next";

import { NewSpaceForm } from "@/components/entities/create/NewSpaceForm.client";
import { getCanChangeInventory } from "@/lib/eln/getInventory";
import { getCanCreateSpace } from "@/lib/spaces/getCanCreateSpace";

export const metadata: Metadata = { title: "New space" };

/** Page for a new space. */
export default async function NewSpacePage() {
  const [canCreate, canChangeInventory] = await Promise.all([
    getCanCreateSpace(),
    getCanChangeInventory(),
  ]);
  return (
    <NewSpaceForm
      canCreate={canCreate}
      canChangeInventory={canChangeInventory}
    />
  );
}
