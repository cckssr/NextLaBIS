import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityHeader } from "@/components/entities/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/EntityIdentification.client";
import { EntityPageLayout } from "@/components/entities/EntityPageLayout.server";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getDatasetOverview } from "@/lib/datasets/getDatasetOverview";
import { OpenbisPermId } from "@/lib/model/OpenBISModel";

/**
 * Props for the DatasetPage component.
 *
 * @param params - The route parameters containing the datasetPermId.
 */
export interface DatasetPageProps {
  params: Promise<{ datasetPermId: OpenbisPermId }>;
}

/** The browser tab shows the code. */
export async function generateMetadata({
  params,
}: DatasetPageProps): Promise<Metadata> {
  const { datasetPermId } = await params;
  const overview = await getDatasetOverview(datasetPermId);
  return { title: overview?.dataset.code };
}

/**
 * Overview page for a specific dataset.
 */
export default async function DatasetPage({ params }: DatasetPageProps) {
  const { datasetPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getDatasetOverview(datasetPermId),
    getBreadcrumbs("DATASET", datasetPermId),
  ]);
  if (!overview) notFound();
  const { dataset } = overview;

  return (
    <EntityPageLayout
      kind="DATASET"
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      header={<EntityHeader entity={dataset} />}
      identification={<EntityIdentification entity={dataset} />}
      sections={{}}
    />
  );
}
