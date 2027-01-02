import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityTypePage } from "@/components/settings/EntityTypePage.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getEntityType } from "@/lib/masterdata/getEntityType";
import { getTypeGroups } from "@/lib/masterdata/getTypeGroups";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

export interface EntityTypePageRouteProps {
  params: Promise<{ types: string; typeCode: string }>;
}

export async function generateMetadata({
  params,
}: EntityTypePageRouteProps): Promise<Metadata> {
  return { title: decodeURIComponent((await params).typeCode) };
}

/** A type with its fields. */
export default async function Page({ params }: EntityTypePageRouteProps) {
  const { types, typeCode } = await params;
  const kind = parseTypeKind(types);
  if (!kind) notFound();
  const [type, groups, canEdit] = await Promise.all([
    getEntityType(kind, decodeURIComponent(typeCode)),
    kind === "OBJECT" ? getTypeGroups() : null,
    getCanManageTypes(),
  ]);
  if (!type) notFound();
  return <EntityTypePage type={type} groups={groups} canEdit={canEdit} />;
}
