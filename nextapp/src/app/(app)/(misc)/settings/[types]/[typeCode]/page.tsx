import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityTypePage } from "@/components/settings/EntityTypePage.client";
import { getEntityType } from "@/lib/masterdata/getEntityType";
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
  const type =
    kind && (await getEntityType(kind, decodeURIComponent(typeCode)));
  if (!type) notFound();
  return <EntityTypePage type={type} />;
}
