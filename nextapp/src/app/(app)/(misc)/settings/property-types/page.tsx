import type { Metadata } from "next";

import { PropertyTypeList } from "@/components/settings/PropertyTypeList.client";
import { getCanManageTypes } from "@/lib/masterdata/getCanManageTypes";
import { getPropertyTypes } from "@/lib/masterdata/getPropertyTypes";

export const metadata: Metadata = { title: "Property types" };

/** All property types of the server. */
export default async function PropertyTypesPage() {
  const [types, canManage] = await Promise.all([
    getPropertyTypes(),
    getCanManageTypes(),
  ]);
  return <PropertyTypeList types={types} canManage={canManage} />;
}
