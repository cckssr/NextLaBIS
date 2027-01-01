import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityHistoryPage } from "@/components/entities/history/EntityHistoryPage.server";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import {
  getEntityHistory,
  getHistoryTitle,
} from "@/lib/history/getEntityHistory";
import { parseHistoryView } from "@/lib/history/historyView";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface DatasetHistoryPageProps {
  params: Promise<{ datasetPermId: OpenbisPermId }>;
  /** The filters. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: DatasetHistoryPageProps): Promise<Metadata> {
  const { datasetPermId } = await params;
  return { title: await getHistoryTitle("DATASET", datasetPermId) };
}

/** What changed in a dataset, by whom, and when. */
export default async function DatasetHistoryPage({
  params,
  searchParams,
}: DatasetHistoryPageProps) {
  const { datasetPermId } = await params;
  const view = parseHistoryView(await searchParams);
  const [history, crumbs] = await Promise.all([
    getEntityHistory("DATASET", datasetPermId, view),
    getBreadcrumbs("DATASET", datasetPermId),
  ]);
  if (!history) notFound();

  return (
    <EntityHistoryPage
      history={history}
      view={view}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
