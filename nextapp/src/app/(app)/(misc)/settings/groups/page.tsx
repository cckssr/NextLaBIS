import type { Metadata } from "next";

import { GroupList } from "@/components/settings/GroupList.client";
import { getServerAccess } from "@/lib/access/getAccess";

export const metadata: Metadata = { title: "User groups" };

/** All groups of users. */
export default async function GroupsPage() {
  return <GroupList {...await getServerAccess()} />;
}
