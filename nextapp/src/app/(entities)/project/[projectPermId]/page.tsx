import { OpenbisPermId } from "@/lib/model/OpenBISModel";
import { Text, Title } from "@mantine/core";
import { notFound } from "next/navigation";
import { EntityPageLayout } from "@/components/entities/EntityPageLayout.server";
import { EntityTable } from "@/components/entities/EntityTable.client";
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
  const { project, collections } = overview;

  return (
    <EntityPageLayout
      kind="PROJECT"
      breadcrumbs={<Breadcrumbs crumbs={crumbs} />}
      header={
        <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
          {project.code}
        </Title>
      }
      sections={{
        description: project.description
          ? { content: <Text>{project.description}</Text> }
          : undefined,
        collections: {
          count: collections.length,
          emptyText: "No collections",
          content: (
            <EntityTable
              rows={collections.map((collection) => ({
                ...collection,
                type: collection.collectionType,
              }))}
            />
          ),
        },
      }}
    />
  );
}
