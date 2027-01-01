import type { Metadata } from "next";

import { NewSpaceForm } from "@/components/entities/create/NewSpaceForm.client";
import { getCanCreateSpace } from "@/lib/spaces/getCanCreateSpace";

export const metadata: Metadata = { title: "New space" };

/** Page for a new space. */
export default async function NewSpacePage() {
  return <NewSpaceForm canCreate={await getCanCreateSpace()} />;
}
