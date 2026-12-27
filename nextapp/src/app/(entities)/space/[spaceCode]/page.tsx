import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { EntityHeader } from "@/components/entities/page/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/page/EntityIdentification.client";
import { EntityPageLayout } from "@/components/entities/page/EntityPageLayout.server";
import { EntityStickyHeader } from "@/components/entities/page/EntityStickyHeader.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { RichTextView } from "@/components/shared/RichText/RichTextView";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getSpaceOverview } from "@/lib/spaces/getSpaceOverview";

/**
 * Props for the SpaceOverviewPage component.
 *
 * @param params - The route parameters containing the spaceCode.
 */
export interface SpaceOverviewPageProps {
  params: Promise<{ spaceCode: string }>;
}

/** The browser tab shows the code. */
export async function generateMetadata({
  params,
}: SpaceOverviewPageProps): Promise<Metadata> {
  const { spaceCode } = await params;
  const overview = await getSpaceOverview(spaceCode);
  return { title: overview?.space.code };
}

/**
 * Overview page for a specific space.
 */
export default async function SpaceOverviewPage({
  params,
}: SpaceOverviewPageProps) {
  const { spaceCode } = await params;
  const [overview, crumbs] = await Promise.all([
    getSpaceOverview(spaceCode),
    getBreadcrumbs("SPACE", spaceCode),
  ]);
  if (!overview) notFound();
  const { space, projects, objects } = overview;

  return (
    <EntityPageLayout
      kind="SPACE"
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      header={<EntityHeader entity={space} />}
      stickyHeader={<EntityStickyHeader entity={space} />}
      identification={<EntityIdentification entity={space} />}
      sections={{
        description: space.description
          ? { content: <RichTextView value={space.description} /> }
          : undefined,
        projects: {
          count: projects.length,
          actions: !space.frozenForProjects && (
            <NewEntityButton kind="PROJECT" placeId={space.permId} />
          ),
          content: <EntityTable rows={projects} />,
        },
        // Rare, so an empty section would only be noise.
        objects:
          objects.length > 0
            ? {
                title: "Objects without project",
                count: objects.length,
                content: <EntityTable rows={objects} />,
              }
            : undefined,
      }}
    />
  );
}
