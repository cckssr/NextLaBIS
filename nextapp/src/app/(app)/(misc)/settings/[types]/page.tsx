import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityTypeList } from "@/components/settings/EntityTypeList.client";
import { ENTITY_KIND_LABELS } from "@/lib/entities/entityKindLabels";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getEntityTypes } from "@/lib/masterdata/getEntityTypes";
import { parseTypeKind } from "@/lib/masterdata/typeHref";

export interface EntityTypeListPageProps {
  /** E.g. `object-types`. */
  params: Promise<{ types: string }>;
}

export async function generateMetadata({
  params,
}: EntityTypeListPageProps): Promise<Metadata> {
  const kind = parseTypeKind((await params).types);
  return { title: kind ? `${ENTITY_KIND_LABELS[kind]} types` : "Not found" };
}

/** All types of a kind. */
export default async function EntityTypeListPage({
  params,
}: EntityTypeListPageProps) {
  const kind = parseTypeKind((await params).types);
  if (!kind) notFound();
  const [types, canManage] = await Promise.all([
    getEntityTypes(kind),
    getCanManageTypes(),
  ]);
  return (
    <EntityTypeList
      key={kind}
      kind={kind}
      types={types}
      canManage={canManage}
    />
  );
}
