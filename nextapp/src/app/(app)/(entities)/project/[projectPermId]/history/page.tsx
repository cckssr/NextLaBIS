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

interface ProjectHistoryPageProps {
  params: Promise<{ projectPermId: OpenbisPermId }>;
  /** The filters. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: ProjectHistoryPageProps): Promise<Metadata> {
  const { projectPermId } = await params;
  return { title: await getHistoryTitle("PROJECT", projectPermId) };
}

/** What changed in a project, by whom, and when. */
export default async function ProjectHistoryPage({
  params,
  searchParams,
}: ProjectHistoryPageProps) {
  const { projectPermId } = await params;
  const view = parseHistoryView(await searchParams);
  const [history, crumbs] = await Promise.all([
    getEntityHistory("PROJECT", projectPermId, view),
    getBreadcrumbs("PROJECT", projectPermId),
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
