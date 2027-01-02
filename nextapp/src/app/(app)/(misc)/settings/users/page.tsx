import type { Metadata } from "next";

import { UserList } from "@/components/settings/UserList.client";
import { getServerAccess } from "@/lib/access/getAccess";

export const metadata: Metadata = { title: "Users" };

/** All users of the server. */
export default async function UsersPage() {
  return <UserList {...await getServerAccess()} />;
}
