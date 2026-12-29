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

interface CollectionHistoryPageProps {
  params: Promise<{ collectionPermId: OpenbisPermId }>;
  /** The filters. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: CollectionHistoryPageProps): Promise<Metadata> {
  const { collectionPermId } = await params;
  return { title: await getHistoryTitle("COLLECTION", collectionPermId) };
}

/** What changed in a collection, by whom, and when. */
export default async function CollectionHistoryPage({
  params,
  searchParams,
}: CollectionHistoryPageProps) {
  const { collectionPermId } = await params;
  const view = parseHistoryView(await searchParams);
  const [history, crumbs] = await Promise.all([
    getEntityHistory("COLLECTION", collectionPermId, view),
    getBreadcrumbs("COLLECTION", collectionPermId),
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
