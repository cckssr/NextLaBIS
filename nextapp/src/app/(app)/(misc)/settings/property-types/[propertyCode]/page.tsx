import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PropertyTypePage } from "@/components/settings/PropertyTypePage.client";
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
  const details = await getPropertyType(
    decodeURIComponent((await params).propertyCode),
  );
  if (!details) notFound();
  return <PropertyTypePage {...details} />;
}
