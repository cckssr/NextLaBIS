import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TypeGroupList } from "@/components/settings/TypeGroupList.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getEntityTypes } from "@/lib/masterdata/getEntityTypes";
import { getTypeGroups } from "@/lib/masterdata/getTypeGroups";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

export const metadata: Metadata = { title: "Groups of object types" };

/** All groups of object types; other types have none, nor does openBIS 20.10. */
export default async function TypeGroupsPage({
  params,
}: {
  params: Promise<{ types: string }>;
}) {
  if (parseTypeKind((await params).types) !== "OBJECT") notFound();
  const [groups, types, canManage] = await Promise.all([
    getTypeGroups(),
    getEntityTypes("OBJECT"),
    getCanManageTypes(),
  ]);
  if (!groups) notFound();
  return (
    <TypeGroupList
      groups={groups}
      typeCodes={types.map(({ code }) => code)}
      canManage={canManage}
    />
  );
}
