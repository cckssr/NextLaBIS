import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityFilesPage } from "@/components/entities/files/EntityFilesPage.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getFilesPage, getFilesTitle } from "@/lib/files/getFilesPage";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface CollectionFilesPageProps {
  /** The folder in the address is read in the browser (`filesView.ts`). */
  params: Promise<{ collectionPermId: OpenbisPermId }>;
}

export async function generateMetadata({
  params,
}: CollectionFilesPageProps): Promise<Metadata> {
  const { collectionPermId } = await params;
  return { title: await getFilesTitle("COLLECTION", collectionPermId) };
}

/** All files of a collection, with their folders. */
export default async function CollectionFilesPage({
  params,
}: CollectionFilesPageProps) {
  const { collectionPermId } = await params;
  const [data, crumbs] = await Promise.all([
    getFilesPage("COLLECTION", collectionPermId),
    getBreadcrumbs("COLLECTION", collectionPermId),
  ]);
  if (!data) notFound();

  return (
    <EntityFilesPage
      data={data}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
