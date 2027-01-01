import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityFilesPage } from "@/components/entities/files/EntityFilesPage.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getFilesPage, getFilesTitle } from "@/lib/files/getFilesPage";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface DatasetFilesPageProps {
  /** The folder in the address is read in the browser (`filesView.ts`). */
  params: Promise<{ datasetPermId: OpenbisPermId }>;
}

export async function generateMetadata({
  params,
}: DatasetFilesPageProps): Promise<Metadata> {
  const { datasetPermId } = await params;
  return { title: await getFilesTitle("DATASET", datasetPermId) };
}

/** All files of a dataset, with their folders. */
export default async function DatasetFilesPage({
  params,
}: DatasetFilesPageProps) {
  const { datasetPermId } = await params;
  const [data, crumbs] = await Promise.all([
    getFilesPage("DATASET", datasetPermId),
    getBreadcrumbs("DATASET", datasetPermId),
  ]);
  if (!data) notFound();

  return (
    <EntityFilesPage
      data={data}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
