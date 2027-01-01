import type { Metadata } from "next";

import { PropertyTypeList } from "@/components/settings/PropertyTypeList.client";
import { getPropertyTypes } from "@/lib/masterdata/getPropertyTypes";

export const metadata: Metadata = { title: "Property types" };

/** All property types of the server. */
export default async function PropertyTypesPage() {
  return <PropertyTypeList types={await getPropertyTypes()} />;
}
