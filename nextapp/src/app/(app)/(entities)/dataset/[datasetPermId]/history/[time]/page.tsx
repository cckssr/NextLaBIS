import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityStatePage } from "@/components/entities/history/EntityStatePage.server";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getHistoryTitle } from "@/lib/history/getEntityHistory";
import { getEntityState } from "@/lib/history/getEntityState";
import { parseStateTime } from "@/lib/history/historyView";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface DatasetStatePageProps {
  /** The time is in milliseconds. */
  params: Promise<{ datasetPermId: OpenbisPermId; time: string }>;
}

export async function generateMetadata({
  params,
}: DatasetStatePageProps): Promise<Metadata> {
  const { datasetPermId } = await params;
  return { title: await getHistoryTitle("DATASET", datasetPermId) };
}

/** What openBIS had stored of a dataset at an earlier time. */
export default async function DatasetStatePage({
  params,
}: DatasetStatePageProps) {
  const { datasetPermId, time } = await params;
  const at = parseStateTime(time);
  if (at === null) notFound();
  const [state, crumbs] = await Promise.all([
    getEntityState("DATASET", datasetPermId, at),
    getBreadcrumbs("DATASET", datasetPermId),
  ]);
  if (!state) notFound();

  return (
    <EntityStatePage
      state={state}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
