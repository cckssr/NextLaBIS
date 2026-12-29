import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityStatePage } from "@/components/entities/history/EntityStatePage.server";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getHistoryTitle } from "@/lib/history/getEntityHistory";
import { getEntityState } from "@/lib/history/getEntityState";
import { parseStateTime } from "@/lib/history/historyView";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface CollectionStatePageProps {
  /** The time is in milliseconds. */
  params: Promise<{ collectionPermId: OpenbisPermId; time: string }>;
}

export async function generateMetadata({
  params,
}: CollectionStatePageProps): Promise<Metadata> {
  const { collectionPermId } = await params;
  return { title: await getHistoryTitle("COLLECTION", collectionPermId) };
}

/** What openBIS had stored of a collection at an earlier time. */
export default async function CollectionStatePage({
  params,
}: CollectionStatePageProps) {
  const { collectionPermId, time } = await params;
  const at = parseStateTime(time);
  if (at === null) notFound();
  const [state, crumbs] = await Promise.all([
    getEntityState("COLLECTION", collectionPermId, at),
    getBreadcrumbs("COLLECTION", collectionPermId),
  ]);
  if (!state) notFound();

  return (
    <EntityStatePage
      state={state}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
