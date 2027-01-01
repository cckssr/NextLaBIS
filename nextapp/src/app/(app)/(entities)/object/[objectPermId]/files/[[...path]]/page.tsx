import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityFilesPage } from "@/components/entities/files/EntityFilesPage.client";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getFilesPage, getFilesTitle } from "@/lib/files/getFilesPage";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface ObjectFilesPageProps {
  /** The folder in the address is read in the browser (`filesView.ts`). */
  params: Promise<{ objectPermId: OpenbisPermId }>;
}

export async function generateMetadata({
  params,
}: ObjectFilesPageProps): Promise<Metadata> {
  const { objectPermId } = await params;
  return { title: await getFilesTitle("OBJECT", objectPermId) };
}

/** All files of an object, with their folders. */
export default async function ObjectFilesPage({
  params,
}: ObjectFilesPageProps) {
  const { objectPermId } = await params;
  const [data, crumbs] = await Promise.all([
    getFilesPage("OBJECT", objectPermId),
    getBreadcrumbs("OBJECT", objectPermId),
  ]);
  if (!data) notFound();

  return (
    <EntityFilesPage
      data={data}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
