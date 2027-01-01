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

interface ObjectHistoryPageProps {
  params: Promise<{ objectPermId: OpenbisPermId }>;
  /** The filters. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: ObjectHistoryPageProps): Promise<Metadata> {
  const { objectPermId } = await params;
  return { title: await getHistoryTitle("OBJECT", objectPermId) };
}

/** What changed in an object, by whom, and when. */
export default async function ObjectHistoryPage({
  params,
  searchParams,
}: ObjectHistoryPageProps) {
  const { objectPermId } = await params;
  const view = parseHistoryView(await searchParams);
  const [history, crumbs] = await Promise.all([
    getEntityHistory("OBJECT", objectPermId, view),
    getBreadcrumbs("OBJECT", objectPermId),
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
