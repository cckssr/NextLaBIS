import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntityStatePage } from "@/components/entities/history/EntityStatePage.server";
import { Breadcrumbs } from "@/components/entities/page/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getHistoryTitle } from "@/lib/history/getEntityHistory";
import { getEntityState } from "@/lib/history/getEntityState";
import { parseStateTime } from "@/lib/history/historyView";
import type { OpenbisPermId } from "@/lib/model/OpenBISModel";

interface ProjectStatePageProps {
  /** The time is in milliseconds. */
  params: Promise<{ projectPermId: OpenbisPermId; time: string }>;
}

export async function generateMetadata({
  params,
}: ProjectStatePageProps): Promise<Metadata> {
  const { projectPermId } = await params;
  return { title: await getHistoryTitle("PROJECT", projectPermId) };
}

/** What openBIS had stored of a project at an earlier time. */
export default async function ProjectStatePage({
  params,
}: ProjectStatePageProps) {
  const { projectPermId, time } = await params;
  const at = parseStateTime(time);
  if (at === null) notFound();
  const [state, crumbs] = await Promise.all([
    getEntityState("PROJECT", projectPermId, at),
    getBreadcrumbs("PROJECT", projectPermId),
  ]);
  if (!state) notFound();

  return (
    <EntityStatePage
      state={state}
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
    />
  );
}
