import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityTypePicker } from "@/components/entities/create/EntityTypePicker.client";
import { NewEntityForm } from "@/components/entities/create/NewEntityForm.client";
import { getDatasetTypeChoice } from "@/lib/datasets/getDatasetTypeChoice";
import { getNewDataset } from "@/lib/datasets/getNewDataset";
import { firstParam } from "@/lib/utils/firstParam";

export const metadata: Metadata = { title: "New dataset" };

/** What `newEntityHref` writes for a dataset. */
export interface NewDatasetPageProps {
  searchParams: Promise<Partial<Record<"type" | "in", string | string[]>>>;
}

/**
 * Page for a new dataset: first its type, then the form of that type. It needs
 * an object or a collection, so it is reached only from their pages.
 */
export default async function NewDatasetPage({
  searchParams,
}: NewDatasetPageProps) {
  const params = await searchParams;
  const typeCode = firstParam(params.type);
  const placeId = firstParam(params.in);
  if (!placeId) notFound();

  if (!typeCode) {
    const choice = await getDatasetTypeChoice(placeId);
    if (!choice) notFound();
    return <EntityTypePicker {...choice} />;
  }

  const newDataset = await getNewDataset({ typeCode, placeId });
  if (!newDataset) notFound();
  return (
    <NewEntityForm
      key={JSON.stringify([typeCode, placeId])}
      newEntity={newDataset}
    />
  );
}
