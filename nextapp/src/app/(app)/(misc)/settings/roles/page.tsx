import type { Metadata } from "next";

import { RoleList } from "@/components/settings/RoleList.client";
import { getServerAccess } from "@/lib/access/getAccess";

export const metadata: Metadata = { title: "Roles" };

/** Who may do what on the whole server, in a space, or in a project. */
export default async function RolesPage() {
  return <RoleList {...await getServerAccess()} />;
}
