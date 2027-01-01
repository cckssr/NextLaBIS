import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PropertyTypePage } from "@/components/settings/PropertyTypePage.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getPropertyType } from "@/lib/masterdata/getPropertyType";

export interface PropertyTypePageRouteProps {
  params: Promise<{ propertyCode: string }>;
}

export async function generateMetadata({
  params,
}: PropertyTypePageRouteProps): Promise<Metadata> {
  return { title: decodeURIComponent((await params).propertyCode) };
}

/** A property type and where it is used. */
export default async function Page({ params }: PropertyTypePageRouteProps) {
  const { propertyCode } = await params;
  const [details, canEdit] = await Promise.all([
    getPropertyType(decodeURIComponent(propertyCode)),
    getCanManageTypes(),
  ]);
  if (!details) notFound();
  return <PropertyTypePage {...details} canEdit={canEdit} />;
}
