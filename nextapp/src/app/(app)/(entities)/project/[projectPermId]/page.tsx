import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { Text } from "@mantine/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewEntityButton } from "@/components/entities/create/NewEntityButton.client";
import { EntityHeader } from "@/components/entities/page/EntityHeader.client";
import { EntityIdentification } from "@/components/entities/page/EntityIdentification.client";
import { EntityPageLayout } from "@/components/entities/page/EntityPageLayout.server";
import { EntityStickyHeader } from "@/components/entities/page/EntityStickyHeader.client";
import { EntityTable } from "@/components/entities/tables/EntityTable.client";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs.client";
import { getBreadcrumbs } from "@/lib/breadcrumbs/getBreadcrumbs";
import { getProjectOverview } from "@/lib/projects/getProjectOverview";

/**
 * Props for the ProjectOverviewPage component.
 *
 * @param params - The route parameters containing the projectPermId.
 */
export interface ProjectOverviewPageProps {
  params: Promise<{ projectPermId: OpenbisPermId }>;
}

/** The browser tab shows the code. */
export async function generateMetadata({
  params,
}: ProjectOverviewPageProps): Promise<Metadata> {
  const { projectPermId } = await params;
  const overview = await getProjectOverview(projectPermId);
  return { title: overview?.project.code };
}

/**
 * Overview page for a specific project.
 */
export default async function ProjectOverviewPage({
  params,
}: ProjectOverviewPageProps) {
  const { projectPermId } = await params;
  const [overview, crumbs] = await Promise.all([
    getProjectOverview(projectPermId),
    getBreadcrumbs("PROJECT", projectPermId),
  ]);
  if (!overview) notFound();
  const { project, collections, objects } = overview;

  return (
    <EntityPageLayout
      kind="PROJECT"
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      header={<EntityHeader entity={project} />}
      stickyHeader={<EntityStickyHeader entity={project} />}
      identification={<EntityIdentification entity={project} />}
      sections={{
        description: project.description
          ? {
              content: (
                <Text style={{ whiteSpace: "pre-line" }}>
                  {project.description}
                </Text>
              ),
            }
          : undefined,
        collections: {
          count: collections.length,
          actions: !project.frozenForCollections && (
            <NewEntityButton kind="COLLECTION" placeId={project.permId} />
          ),
          content: <EntityTable rows={collections} />,
        },
        objects: {
          // Not all objects of the project, see `isInProjectOverview`.
          title: "Objects in overview",
          count: objects.length,
          actions: !project.frozenForObjects && (
            <NewEntityButton kind="OBJECT" placeId={project.permId} />
          ),
          emptyText:
            "No objects marked “Show in project overview” or without a collection",
          content: <EntityTable rows={objects} ownerColumns={["collection"]} />,
        },
      }}
    />
  );
}
