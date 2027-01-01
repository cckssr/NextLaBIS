import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityTypePicker } from "@/components/entities/create/EntityTypePicker.client";
import { NewEntityForm } from "@/components/entities/create/NewEntityForm.client";
import { getCollectionTypeChoice } from "@/lib/collections/getCollectionTypeChoice";
import { getNewCollection } from "@/lib/collections/getNewCollection";
import { getCanCreateSpace } from "@/lib/spaces/getCanCreateSpace";
import { firstParam } from "@/lib/utils/firstParam";

export const metadata: Metadata = { title: "New collection" };

/** What `newEntityHref` writes for a collection. */
export interface NewCollectionPageProps {
  searchParams: Promise<Partial<Record<"type" | "in", string | string[]>>>;
}

/** Page for a new collection: first its type, then the form of that type. */
export default async function NewCollectionPage({
  searchParams,
}: NewCollectionPageProps) {
  const params = await searchParams;
  const typeCode = firstParam(params.type);
  const projectId = firstParam(params.in);

  if (!typeCode) {
    const [choice, canCreateSpace] = await Promise.all([
      getCollectionTypeChoice(projectId),
      getCanCreateSpace(),
    ]);
    return <EntityTypePicker {...choice} canCreateSpace={canCreateSpace} />;
  }

  const newCollection = await getNewCollection({ typeCode, projectId });
  if (!newCollection) notFound();
  return (
    <NewEntityForm
      key={JSON.stringify([typeCode, projectId])}
      newEntity={newCollection}
    />
  );
}
