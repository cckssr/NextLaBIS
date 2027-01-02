import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { TypeFieldEditor } from "@/components/settings/TypeFieldEditor.client";
import { getCanLimitValues } from "@/lib/masterdata/getCanLimitValues";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getEntityType } from "@/lib/masterdata/getEntityType";
import { getPropertyTypes } from "@/lib/masterdata/getPropertyTypes";
import { canEditFields } from "@/lib/masterdata/internalTypes";
import { parseTypeKind, typeHref } from "@/lib/masterdata/typeHref";

export interface EditTypeFieldsPageProps {
  params: Promise<{ types: string; typeCode: string }>;
}

export async function generateMetadata({
  params,
}: EditTypeFieldsPageProps): Promise<Metadata> {
  return {
    title: `Edit properties of ${decodeURIComponent((await params).typeCode)}`,
  };
}

/** The fields of a type, to edit. If that is not possible, the type itself. */
export default async function Page({ params }: EditTypeFieldsPageProps) {
  const { types, typeCode } = await params;
  const kind = parseTypeKind(types);
  if (!kind) notFound();
  const [type, canManage, propertyTypes, canLimitValues] = await Promise.all([
    getEntityType(kind, decodeURIComponent(typeCode)),
    getCanManageTypes(),
    getPropertyTypes(),
    getCanLimitValues(),
  ]);
  if (!type) notFound();
  if (!canManage || !canEditFields(type)) redirect(typeHref(kind, type.code));
  return (
    <TypeFieldEditor
      type={type}
      propertyTypes={propertyTypes}
      canLimitValues={canLimitValues}
    />
  );
}
