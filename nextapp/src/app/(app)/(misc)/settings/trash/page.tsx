import type { Metadata } from "next";

import { TrashList } from "@/components/settings/TrashList.client";
import { getTrash } from "@/lib/trash/getTrash";

export const metadata: Metadata = { title: "Trash" };

/** What the user can restore, or an administrator delete for good. */
export default async function TrashPage() {
  return <TrashList entries={await getTrash()} />;
}
