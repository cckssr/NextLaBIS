import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityStatePage } from "@/components/entities/history/EntityStatePage.server";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getHistoryTitle } from "@/lib/history/getEntityHistory";
import { getEntityState } from "@/lib/history/getEntityState";
import { parseStateTime } from "@/lib/history/historyView";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface ObjectStatePageProps {
  /** The time is in milliseconds. */
  params: Promise<{ objectPermId: OpenbisPermId; time: string }>;
}

export async function generateMetadata({
  params,
}: ObjectStatePageProps): Promise<Metadata> {
  const { objectPermId } = await params;
  return { title: await getHistoryTitle("OBJECT", objectPermId) };
}

/** What openBIS had stored of an object at an earlier time. */
export default async function ObjectStatePage({
  params,
}: ObjectStatePageProps) {
  const { objectPermId, time } = await params;
  const at = parseStateTime(time);
  if (at === null) notFound();
  const [state, crumbs] = await Promise.all([
    getEntityState("OBJECT", objectPermId, at),
    getBreadcrumbs("OBJECT", objectPermId),
  ]);
  if (!state) notFound();

  return (
    <EntityStatePage
      state={state}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
